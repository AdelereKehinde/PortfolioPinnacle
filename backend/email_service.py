from typing import Dict, Any
from config import settings

async def send_email_notification(
    subject: str,
    recipient: str,
    template: str,
    context: Dict[str, Any]
) -> bool:
    """Send email notification - placeholder for now"""
    print(f"Email would be sent to: {recipient}")
    print(f"Subject: {subject}")
    print(f"Template: {template}")
    print(f"Context: {context}")
    
    # In production, you would integrate with an email service
    # For now, just log to console
    return True

def render_email_template(template: str, context: Dict[str, Any]) -> str:
    """Render email template with context"""
    templates = {
        "new_comment": f"""
        <h2>New Comment Received</h2>
        <p><strong>Name:</strong> {context.get('name', 'N/A')}</p>
        <p><strong>Email:</strong> {context.get('email', 'N/A')}</p>
        <p><strong>Message:</strong> {context.get('message', 'N/A')}</p>
        <p>Please review in the admin dashboard.</p>
        """,
        
        "new_message": f"""
        <h2>New Contact Message</h2>
        <p><strong>Name:</strong> {context.get('name', 'N/A')}</p>
        <p><strong>Email:</strong> {context.get('email', 'N/A')}</p>
        <p><strong>Subject:</strong> {context.get('subject', 'N/A')}</p>
        <p><strong>Message:</strong> {context.get('message', 'N/A')}</p>
        <p>Please respond to this message.</p>
        """
    }
    
    return templates.get(template, "<p>Notification</p>")