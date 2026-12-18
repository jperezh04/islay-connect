"""Autenticación segura (hash scrypt + tokens firmados HMAC-SHA256) y control por rol."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session, joinedload

from app.config import SECRET_KEY, TOKEN_EXPIRE_HOURS
from app.database import get_db
from app.models import User

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    """Hashea la contraseña con scrypt y salt aleatorio."""
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
        dklen=32,
    )
    return f"scrypt${salt}${derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verifica contraseña en tiempo constante."""
    try:
        scheme, salt, expected_hex = stored_hash.split("$")
        if scheme != "scrypt":
            return False
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt.encode("utf-8"),
            n=16384,
            r=8,
            p=1,
            dklen=32,
        )
        return hmac.compare_digest(derived.hex(), expected_hex)
    except ValueError:
        return False


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_access_token(user_id: int, role: str) -> str:
    """Genera un token firmado tipo JWT (HS256) sin dependencias frágiles en Windows."""
    header = {"alg": "HS256", "typ": "JWT"}
    exp = datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRE_HOURS)
    payload = {
        "sub": str(user_id),
        "role": role,
        "exp": int(exp.timestamp()),
    }
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{payload_b64}.{_b64url_encode(signature)}"


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        header_b64, payload_b64, sig_b64 = token.split(".")
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
        provided_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, provided_sig):
            raise ValueError("Firma inválida")
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(datetime.now(timezone.utc).timestamp()):
            raise ValueError("Token expirado")
        return payload
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesión inválida o expirada. Inicia sesión nuevamente.",
        ) from exc


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Se requiere iniciar sesión para realizar esta acción.",
        )
    payload = decode_access_token(credentials.credentials)
    user_id = int(payload["sub"])
    user = (
        db.query(User)
        .options(joinedload(User.supplier_profile), joinedload(User.company_profile))
        .filter(User.id == user_id)
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario no encontrado.",
        )
    return user


def require_role(role: str):
    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role != role:
            role_label = "proveedor" if role == "supplier" else "empresa contratante"
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Esta acción solo está disponible para cuentas con rol de {role_label}.",
            )
        return current_user

    return _checker


def compute_readiness(supplier) -> tuple[int, str]:
    """Calcula nivel de preparación empresarial basado en completitud declarada."""
    checks = [
        bool(supplier.commercial_name),
        bool(supplier.ruc and len(supplier.ruc) == 11),
        bool(supplier.description and len(supplier.description.strip()) >= 15),
        bool(supplier.products_services),
        supplier.max_capacity > 0,
        supplier.reference_price_pen > 0,
        supplier.experience_years >= 1,
        len(supplier.certifications) >= 1,
        any(v is True for v in (supplier.declared_documents or {}).values()),
        supplier.availability == "available",
    ]
    score = int(round((sum(checks) / len(checks)) * 100))
    if score >= 80:
        label = "Listo para articulación colaborativa"
    elif score >= 60:
        label = "Preparación intermedia (completa certificaciones)"
    else:
        label = "Perfil inicial (requiere completar datos)"
    return score, label
