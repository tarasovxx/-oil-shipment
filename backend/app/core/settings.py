from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    project_name: str = "Oil Shipment AI Ops"
    api_v1_prefix: str = "/api/v1"
    env: str = "dev"
    allowed_origins: str = "*"  # comma-separated
    debug: bool = False

    # Database settings
    postgres_host: str = "db"
    postgres_port: int = 5432
    postgres_user: str = "appuser"
    postgres_password: str = "apppassword"
    postgres_db: str = "appdb"
    
    # Connection pool settings
    postgres_pool_size: int = 10
    postgres_max_overflow: int = 20
    postgres_pool_timeout: int = 30

    class Config:
        env_prefix = "APP_"
        case_sensitive = False

    @property
    def sqlalchemy_database_uri(self) -> str:
        return (
            f"postgresql+psycopg://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]


