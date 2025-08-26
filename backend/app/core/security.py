from typing import Optional

from fastapi import Depends, Header, HTTPException, status


class Principal:
    def __init__(self, subject: str, role: str):
        self.subject = subject
        self.role = role


def get_current_principal(
    x_ssl_client_cn: Optional[str] = Header(default=None, alias="X-SSL-Client-CN"),
    x_user_role: Optional[str] = Header(default=None, alias="X-User-Role"),
) -> Principal:
    subject = x_ssl_client_cn or "anonymous"
    role = x_user_role or "viewer"
    return Principal(subject=subject, role=role)


def require_roles(*allowed_roles: str):
    def dependency(principal: Principal = Depends(get_current_principal)) -> Principal:
        if allowed_roles and principal.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="insufficient_role",
            )
        return principal

    return dependency


