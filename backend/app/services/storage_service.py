"""Supabase S3-compatible object storage & EXIF-stripping image processor."""

import io
import uuid
from typing import Optional
import boto3
from botocore.client import Config
from PIL import Image

from app.core.config import settings

ALLOWED_FORMATS = {"JPEG": ("image/jpeg", "jpg"), "PNG": ("image/png", "png"), "WEBP": ("image/webp", "webp")}
MAX_PHOTO_BYTES = 10 * 1024 * 1024  # 10 MB


def _get_s3_client():
    if not settings.S3_ENDPOINT_URL or not settings.S3_ACCESS_KEY_ID or not settings.S3_SECRET_ACCESS_KEY:
        raise RuntimeError("S3 storage credentials are not configured on the server.")
    return boto3.client(
        "s3",
        endpoint_url=settings.S3_ENDPOINT_URL,
        region_name=settings.S3_REGION,
        aws_access_key_id=settings.S3_ACCESS_KEY_ID,
        aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY,
        config=Config(signature_version="s3v4"),
    )


def strip_exif_and_validate(raw_bytes: bytes) -> tuple[bytes, str, str]:
    """Validate real image format, enforce 10 MB limit, and strip EXIF/GPS metadata."""
    if len(raw_bytes) > MAX_PHOTO_BYTES:
        raise ValueError("Image exceeds 10 MB limit.")
    try:
        img = Image.open(io.BytesIO(raw_bytes))
        fmt = (img.format or "").upper()
        if fmt not in ALLOWED_FORMATS:
            raise ValueError(f"Unsupported image format: {fmt}. Allowed: JPEG, PNG, WebP.")
        # Re-encode without EXIF
        clean = Image.new(img.mode if img.mode in ("RGB", "RGBA") else "RGB", img.size)
        clean.putdata(list(img.convert(clean.mode).getdata()))
        out = io.BytesIO()
        clean.save(out, format=fmt, quality=85 if fmt == "JPEG" else None)
        mime, ext = ALLOWED_FORMATS[fmt]
        return out.getvalue(), mime, ext
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError(f"Invalid image file: {exc}")


def upload_hazard_photo(raw_bytes: bytes, user_id: int) -> dict:
    clean_bytes, mime, ext = strip_exif_and_validate(raw_bytes)
    key = f"hazards/{user_id}/{uuid.uuid4().hex}.{ext}"
    client = _get_s3_client()
    client.put_object(
        Bucket=settings.S3_BUCKET,
        Key=key,
        Body=clean_bytes,
        ContentType=mime,
    )
    signed_url = get_signed_photo_url(key)
    return {"object_key": key, "signed_url": signed_url}


def get_signed_photo_url(object_key: str, expires_in: int = 3600) -> Optional[str]:
    try:
        client = _get_s3_client()
        return client.generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.S3_BUCKET, "Key": object_key},
            ExpiresIn=expires_in,
        )
    except Exception:
        return None
