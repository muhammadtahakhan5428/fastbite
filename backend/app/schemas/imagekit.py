from app.schemas.common import CamelModel


class ImageKitAuthResponse(CamelModel):
    token: str
    expire: int
    signature: str
    public_key: str
    url_endpoint: str
