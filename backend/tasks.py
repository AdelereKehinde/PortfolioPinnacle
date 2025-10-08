import aiofiles
from PIL import Image, ImageOps
import io
from email_service import send_email_notification

async def process_image_upload(file_content: bytes, filepath: str):
    """Process and optimize uploaded image"""
    try:
        # Open image
        image = Image.open(io.BytesIO(file_content))
        
        # Fix orientation
        image = ImageOps.exif_transpose(image)
        
        # Convert to RGB if necessary
        if image.mode in ('RGBA', 'LA'):
            background = Image.new('RGB', image.size, (255, 255, 255))
            background.paste(image, mask=image.split()[-1])
            image = background
        
        # Resize if too large
        max_size = (1200, 1200)
        image.thumbnail(max_size, Image.Resampling.LANCZOS)
        
        # Save as WebP with quality optimization
        await save_image_async(image, filepath)
        
    except Exception as e:
        print(f"Error processing image: {e}")
        # Fallback: save original
        async with aiofiles.open(filepath, 'wb') as f:
            await f.write(file_content)

async def save_image_async(image: Image.Image, filepath: str, quality: int = 85):
    """Save image asynchronously"""
    output = io.BytesIO()
    image.save(output, format='WEBP', quality=quality, optimize=True)
    output.seek(0)
    
    async with aiofiles.open(filepath, 'wb') as f:
        await f.write(output.read())

async def send_notification_email(event_type: str, data: dict):
    """Send notification email for important events"""
    if event_type == "new_comment":
        await send_email_notification(
            subject="New Comment - DevVoyager Portfolio",
            recipient="admin@devvoyager.com",  # Change to your email
            template="new_comment",
            context=data
        )
    
    elif event_type == "new_message":
        await send_email_notification(
            subject="New Contact Message - DevVoyager Portfolio",
            recipient="admin@devvoyager.com",  # Change to your email
            template="new_message",
            context=data
        )