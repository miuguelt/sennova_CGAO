from typing import List, Optional
from urllib.parse import quote
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import (
    AuthService, create_access_token, create_password_reset_token,
    get_current_user, get_current_admin, get_password_hash,
    verify_password, verify_password_reset_token
)
from app.config import get_settings
from app.database import get_db, safe_commit
from app.models import User
from app.schemas import (
    LoginRequest, Token, UserCreate, UserResponse, UserUpdate,
    PasswordChange, ForgotPasswordRequest, ResetPasswordRequest
)
from app.services.email_service import EmailService
from app.utils import log_actividad

router = APIRouter(prefix="/auth", tags=["Autenticación"])


@router.post("/login", response_model=Token)
def login(credentials: LoginRequest, db: Session = Depends(get_db)):
    """Iniciar sesión y obtener token JWT."""
    user = AuthService.authenticate_user(db, credentials.email, credentials.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o contraseña incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = create_access_token(user.id, user.email, user.rol)
    log_actividad(
        db, 
        user.id, 
        "login", 
        "Inició sesión en el sistema",
        entidad_tipo="usuario",
        entidad_id=str(user.id)
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Registrar públicamente un aprendiz."""
    if user_data.rol != "aprendiz":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El registro público solo está habilitado para aprendices. Solicite al administrador una cuenta de personal."
        )
    
    user = AuthService.register_user(
        db,
        email=user_data.email,
        password=user_data.password,
        nombre=user_data.nombre,
        rol=user_data.rol,
        sede=user_data.sede
    )
    
    log_actividad(
        db, 
        user.id, 
        "registro", 
        f"Se registró como nuevo {user.rol} en la sede {user.sede}",
        entidad_tipo="usuario",
        entidad_id=str(user.id)
    )
    return user


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Obtener información del usuario actual."""
    return current_user


@router.put("/me", response_model=UserResponse)
def update_me(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Actualizar perfil del usuario actual."""
    update_data = user_update.model_dump(exclude_unset=True) if hasattr(user_update, 'model_dump') else user_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(current_user, field, value)
    
    safe_commit(db)
    db.refresh(current_user)
    return current_user


@router.post("/change-password")
def change_password(
    data: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Cambiar contraseña del usuario actual."""
    if not verify_password(data.old_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Contraseña actual incorrecta"
        )
    
    current_user.password_hash = get_password_hash(data.new_password)
    safe_commit(db)
    
    log_actividad(
        db, 
        current_user.id, 
        "change_password", 
        "Cambió su contraseña de acceso",
        entidad_tipo="usuario",
        entidad_id=str(current_user.id)
    )
    return {"message": "Contraseña actualizada correctamente"}


@router.post("/forgot-password")
def forgot_password(
    data: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Solicita un enlace temporal para restablecer la contraseña sin revelar si el correo existe."""
    user = db.query(User).filter(User.email == str(data.email).strip()).first()
    if user and user.is_active:
        token = create_password_reset_token(user, expires_minutes=30)
        settings = get_settings()
        base_url = settings.FRONTEND_URL.rstrip("/")
        reset_link = f"{base_url}/#/restablecer?token={quote(token, safe='')}"
        import html
        safe_nombre = html.escape(user.nombre or "usuario")
        body_html = (
            f"<h2>Recuperación de contraseña - SENNOVA CGAO</h2>"
            f"<p>Hola {safe_nombre},</p>"
            f"<p>Recibimos una solicitud para restablecer tu contraseña. Este enlace vence en 30 minutos y solo puede usarse una vez:</p>"
            f"<p><a href=\"{reset_link}\">Restablecer contraseña</a></p>"
            f"<p>Si prefieres pegarlo manualmente en la pantalla de ingreso, usa este código:</p>"
            f"<pre>{token}</pre>"
            f"<p>Si no solicitaste este cambio, ignora este mensaje.</p>"
        )
        EmailService.send_email_async(
            user.email,
            "Recuperación de contraseña - SENNOVA CGAO",
            body_html,
            background_tasks,
        )
        log_actividad(
            db,
            user.id,
            "forgot_password",
            "Solicitó recuperación de contraseña",
            entidad_tipo="usuario",
            entidad_id=str(user.id),
        )

    return {
        "message": "Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña."
    }


@router.post("/reset-password")
def reset_password_with_token(
    data: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    """Restablece la contraseña utilizando un token temporal válido."""
    user = verify_password_reset_token(data.token.strip(), db)
    user.password_hash = get_password_hash(data.new_password)
    safe_commit(db)

    log_actividad(
        db,
        user.id,
        "reset_password",
        "Restableció su contraseña mediante enlace de recuperación",
        entidad_tipo="usuario",
        entidad_id=str(user.id),
    )
    return {"message": "Contraseña restablecida correctamente"}


# ==========================================
# ADMIN ROUTES - Gestión de Usuarios
# ==========================================

@router.get("/users", response_model=List[UserResponse])
def list_users(
    skip: int = 0,
    limit: int = 100,
    rol: Optional[str] = None,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Listar todos los usuarios (solo admin)."""
    query = db.query(User)
    if rol:
        query = query.filter(User.rol == rol)
    return query.offset(skip).limit(limit).all()


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Obtener detalle de un usuario (solo admin)."""
    user = db.query(User).filter(User.id == str(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return user


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    user_data: UserCreate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Crear usuario (solo admin, puede crear admins)."""
    return AuthService.register_user(
        db,
        email=user_data.email,
        password=user_data.password,
        nombre=user_data.nombre,
        rol=user_data.rol,
        sede=user_data.sede
    )


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    user_update: UserUpdate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Actualizar cualquier usuario (solo admin)."""
    user = db.query(User).filter(User.id == str(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    
    update_data = user_update.model_dump(exclude_unset=True) if hasattr(user_update, 'model_dump') else user_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(user, field, value)
    
    safe_commit(db)
    db.refresh(user)
    return user


@router.delete("/users/{user_id}")
def delete_user(
    user_id: str,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Desactivar usuario (solo admin)."""
    user = db.query(User).filter(User.id == str(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    
    user.is_active = False
    safe_commit(db)
    return {"message": "Usuario desactivado"}
