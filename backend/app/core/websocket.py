"""WebSocket utilities and middleware."""

import asyncio
import logging
from typing import Dict, Set
from fastapi import WebSocket
from contextlib import asynccontextmanager

logger = logging.getLogger(__name__)


class WebSocketManager:
    """Manages active WebSocket connections for graceful shutdown."""
    
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
        self._shutdown_event = asyncio.Event()
    
    def add_connection(self, websocket: WebSocket) -> None:
        """Add a WebSocket connection to the manager."""
        self.active_connections.add(websocket)
        logger.debug(f"Added WebSocket connection. Total: {len(self.active_connections)}")
    
    def remove_connection(self, websocket: WebSocket) -> None:
        """Remove a WebSocket connection from the manager."""
        self.active_connections.discard(websocket)
        logger.debug(f"Removed WebSocket connection. Total: {len(self.active_connections)}")
    
    @asynccontextmanager
    async def connection_context(self, websocket: WebSocket):
        """Context manager for WebSocket connections."""
        try:
            self.add_connection(websocket)
            yield websocket
        finally:
            self.remove_connection(websocket)
    
    async def shutdown_all(self, timeout: float = 5.0) -> None:
        """Gracefully shutdown all active WebSocket connections."""
        if not self.active_connections:
            logger.info("No active WebSocket connections to shutdown")
            return
        
        logger.info(f"Shutting down {len(self.active_connections)} WebSocket connections...")
        self._shutdown_event.set()
        
        # Close all connections
        close_tasks = []
        for ws in self.active_connections.copy():
            task = asyncio.create_task(self._close_connection_gracefully(ws))
            close_tasks.append(task)
        
        if close_tasks:
            try:
                await asyncio.wait_for(
                    asyncio.gather(*close_tasks, return_exceptions=True),
                    timeout=timeout
                )
                logger.info("All WebSocket connections closed gracefully")
            except asyncio.TimeoutError:
                logger.warning(f"WebSocket shutdown timeout after {timeout}s")
    
    async def _close_connection_gracefully(self, ws: WebSocket) -> None:
        """Close a single WebSocket connection gracefully."""
        try:
            if ws.client_state.name != "DISCONNECTED":
                await ws.close(code=1001, reason="Server shutdown")
        except Exception as e:
            logger.warning(f"Error closing WebSocket: {e}")
        finally:
            self.remove_connection(ws)
    
    @property 
    def is_shutting_down(self) -> bool:
        """Check if shutdown has been initiated."""
        return self._shutdown_event.is_set()


# Global WebSocket manager instance
websocket_manager = WebSocketManager()


async def websocket_error_handler(websocket: WebSocket, error: Exception) -> None:
    """Handle WebSocket errors consistently."""
    client_info = f"{websocket.client.host}:{websocket.client.port}" if websocket.client else "unknown"
    
    # Check common WebSocket errors
    if "ConnectionClosed" in str(type(error)):
        logger.info(f"WebSocket connection closed normally for {client_info}")
    elif "websocket" in str(error).lower() and "disconnect" in str(error).lower():
        logger.info(f"WebSocket disconnected for {client_info}")
    elif websocket_manager.is_shutting_down:
        logger.info(f"WebSocket closed due to server shutdown for {client_info}")
    else:
        error_msg = str(error) if str(error) else f"Unknown error: {type(error).__name__}"
        logger.error(f"WebSocket error for {client_info}: {error_msg}")


async def safe_websocket_send(websocket: WebSocket, data: dict) -> bool:
    """Safely send data through WebSocket with error handling."""
    try:
        if websocket_manager.is_shutting_down:
            return False
            
        await websocket.send_json(data)
        return True
    except Exception as e:
        await websocket_error_handler(websocket, e)
        return False
