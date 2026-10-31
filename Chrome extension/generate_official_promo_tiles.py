import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BASE_DIR = r"C:\Users\setup\Videos\Website\free\Chrome extension"
LOGO_PATH = os.path.join(BASE_DIR, "popup", "logo.png")
POPUP_PATH = os.path.join(BASE_DIR, "screenshorts", "clean_5_games.png")

def get_font(size, bold=False):
    fonts = [
        "segoeuib.ttf" if bold else "segoeui.ttf",
        "arialbd.ttf" if bold else "arial.ttf",
        "tahoma.ttf",
    ]
    for f in fonts:
        p = os.path.join(r"C:\Windows\Fonts", f)
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except:
                pass
    return ImageFont.load_default()

def create_radial_gradient(w, h, inner_rgb, outer_rgb, center_offset=(0.5, 0.5)):
    base = Image.new("RGB", (w, h), outer_rgb)
    draw = ImageDraw.Draw(base)
    cx, cy = int(w * center_offset[0]), int(h * center_offset[1])
    max_radius = int(((w**2 + h**2)**0.5) * 0.75)
    
    # Render smooth rings
    num_steps = 60
    for i in range(num_steps, 0, -1):
        ratio = i / float(num_steps)
        radius = int(max_radius * ratio)
        r = int(inner_rgb[0] * (1 - ratio) + outer_rgb[0] * ratio)
        g = int(inner_rgb[1] * (1 - ratio) + outer_rgb[1] * ratio)
        b = int(inner_rgb[2] * (1 - ratio) + outer_rgb[2] * ratio)
        draw.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=(r, g, b))
    
    return base.filter(ImageFilter.GaussianBlur(radius=int(w * 0.08)))

def draw_rounded_pill(draw, xy, fill, outline=None, width=1, radius=12):
    x0, y0, x1, y1 = xy
    draw.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=fill, outline=outline, width=width)

# ==========================================
# 1. SMALL PROMO TILE (440 x 280, RGB)
# ==========================================
def generate_small_tile():
    w, h = 440, 280
    canvas = create_radial_gradient(w, h, (18, 55, 30), (7, 14, 10), (0.5, 0.42))
    
    # Overlay subtle tech grid / borders
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ov_draw = ImageDraw.Draw(overlay)
    
    # Subtle border glow
    ov_draw.rectangle([4, 4, w - 5, h - 5], outline=(34, 197, 94, 60), width=1)
    ov_draw.rectangle([8, 8, w - 9, h - 9], outline=(21, 128, 61, 35), width=1)
    
    # Tech corner brackets
    c_len = 16
    c_col = (34, 197, 94, 160)
    for cx, cy in [(14, 14), (w - 14, 14), (14, h - 14), (w - 14, h - 14)]:
        dx = c_len if cx < w // 2 else -c_len
        dy = c_len if cy < h // 2 else -c_len
        ov_draw.line([(cx, cy), (cx + dx, cy)], fill=c_col, width=2)
        ov_draw.line([(cx, cy), (cx, cy + dy)], fill=c_col, width=2)
    
    canvas.paste(overlay, (0, 0), overlay)
    draw = ImageDraw.Draw(canvas)
    
    # Load and draw logo
    if os.path.exists(LOGO_PATH):
        logo = Image.open(LOGO_PATH).convert("RGBA")
        logo = logo.resize((68, 68), Image.Resampling.LANCZOS)
        
        # Soft ambient glow behind logo
        glow = Image.new("RGBA", (100, 100), (0, 0, 0, 0))
        g_draw = ImageDraw.Draw(glow)
        g_draw.ellipse([10, 10, 90, 90], fill=(34, 197, 94, 70))
        glow = glow.filter(ImageFilter.GaussianBlur(14))
        
        lx = (w - 68) // 2
        ly = 32
        canvas.paste(glow, (lx - 16, ly - 16), glow)
        canvas.paste(logo, (lx, ly), logo)
    
    # Title "LootOps"
    f_title = get_font(32, bold=True)
    title = "LootOps"
    bbox = draw.textbbox((0, 0), title, font=f_title)
    tw = bbox[2] - bbox[0]
    draw.text(((w - tw) // 2, 108), title, fill=(255, 255, 255), font=f_title)
    
    # Badge Pill: "FREE GAMES TRACKER"
    f_badge = get_font(12, bold=True)
    b_text = "FREE GAMES TRACKER"
    bbox = draw.textbbox((0, 0), b_text, font=f_badge)
    bw = bbox[2] - bbox[0]
    pw = bw + 24
    ph = 26
    px = (w - pw) // 2
    py = 154
    
    draw_rounded_pill(draw, [px, py, px + pw, py + ph], fill=(21, 128, 61), outline=(34, 197, 94), width=1, radius=13)
    draw.text(((w - bw) // 2, py + 5), b_text, fill=(255, 255, 255), font=f_badge)
    
    # Subtitle: "Epic Games & Steam Alerts"
    f_sub = get_font(13, bold=False)
    sub_text = "Epic Games & Steam • Instant Drop Alerts"
    bbox = draw.textbbox((0, 0), sub_text, font=f_sub)
    sw = bbox[2] - bbox[0]
    draw.text(((w - sw) // 2, 192), sub_text, fill=(220, 252, 231), font=f_sub)
    
    # Secondary URL footer
    f_url = get_font(11, bold=True)
    u_text = "100% FREE TO KEEP • lootops.me"
    bbox = draw.textbbox((0, 0), u_text, font=f_url)
    uw = bbox[2] - bbox[0]
    draw.text(((w - uw) // 2, 222), u_text, fill=(110, 138, 120), font=f_url)
    
    # Ensure strict 24-bit RGB (no alpha)
    final_img = canvas.convert("RGB")
    out_path = os.path.join(BASE_DIR, "promo_small_tile.png")
    final_img.save(out_path, format="PNG")
    print(f"Created small tile: {out_path} ({final_img.size}, mode={final_img.mode})")
    return out_path

# ==========================================
# 2. MARQUEE PROMO TILE (1400 x 560, RGB)
# ==========================================
def generate_marquee_tile():
    w, h = 1400, 560
    canvas = create_radial_gradient(w, h, (18, 60, 32), (6, 12, 8), (0.35, 0.45))
    
    # Tech borders overlay
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ov_draw = ImageDraw.Draw(overlay)
    
    ov_draw.rectangle([8, 8, w - 9, h - 9], outline=(34, 197, 94, 60), width=2)
    ov_draw.rectangle([14, 14, w - 15, h - 15], outline=(21, 128, 61, 30), width=1)
    
    # Corner brackets
    c_len = 36
    c_col = (34, 197, 94, 180)
    for cx, cy in [(24, 24), (w - 24, 24), (24, h - 24), (w - 24, h - 24)]:
        dx = c_len if cx < w // 2 else -c_len
        dy = c_len if cy < h // 2 else -c_len
        ov_draw.line([(cx, cy), (cx + dx, cy)], fill=c_col, width=3)
        ov_draw.line([(cx, cy), (cx, cy + dy)], fill=c_col, width=3)
    
    canvas.paste(overlay, (0, 0), overlay)
    draw = ImageDraw.Draw(canvas)
    
    # --- Left Column: Hero Content ---
    left_x = 90
    
    # Top Category Pill
    draw_rounded_pill(draw, [left_x, 60, left_x + 220, 60 + 32], fill=(21, 128, 61), outline=(34, 197, 94), width=1, radius=16)
    f_pill = get_font(13, bold=True)
    draw.text((left_x + 18, 66), "🟢 100% FREE TO KEEP", fill=(255, 255, 255), font=f_pill)
    
    # Brand row: Logo + "LootOps"
    ly = 112
    if os.path.exists(LOGO_PATH):
        logo = Image.open(LOGO_PATH).convert("RGBA")
        logo = logo.resize((84, 84), Image.Resampling.LANCZOS)
        
        # Logo glow
        glow = Image.new("RGBA", (130, 130), (0, 0, 0, 0))
        g_draw = ImageDraw.Draw(glow)
        g_draw.ellipse([10, 10, 120, 120], fill=(34, 197, 94, 80))
        glow = glow.filter(ImageFilter.GaussianBlur(18))
        canvas.paste(glow, (left_x - 20, ly - 20), glow)
        canvas.paste(logo, (left_x, ly), logo)
    
    f_brand = get_font(68, bold=True)
    draw.text((left_x + 104, ly - 2), "LootOps", fill=(255, 255, 255), font=f_brand)
    
    # Headline / Subtitle
    f_head = get_font(28, bold=True)
    draw.text((left_x, 218), "Free Games Tracker & Drop Alerts", fill=(220, 252, 231), font=f_head)
    
    f_desc = get_font(18, bold=False)
    draw.text((left_x, 262), "Never miss limited-time PC giveaways on Epic Games & Steam.", fill=(167, 185, 172), font=f_desc)
    draw.text((left_x, 290), "Add paid games to your permanent library for $0.00.", fill=(167, 185, 172), font=f_desc)
    
    # Feature Bullet Cards
    features = [
        "🎮 Epic Games Weekly & Mystery Drops",
        "🚂 Steam 100% Off Keep-Forever Promos",
        "🔔 Instant Desktop Alerts & Dynamic Toolbar Badge",
        "💎 100% Free • Zero Ads • Direct Sync with lootops.me"
    ]
    f_feat = get_font(15, bold=True)
    start_y = 340
    for i, feat in enumerate(features):
        fy = start_y + (i * 38)
        draw_rounded_pill(draw, [left_x, fy, left_x + 580, fy + 32], fill=(13, 30, 19), outline=(34, 197, 94, 90), width=1, radius=8)
        draw.text((left_x + 14, fy + 6), feat, fill=(240, 253, 244), font=f_feat)
    
    # --- Right Column: Popup Preview Mockup ---
    if os.path.exists(POPUP_PATH):
        popup = Image.open(POPUP_PATH).convert("RGBA")
        
        # Scale mockup to fit nicely on right
        target_h = 440
        aspect = popup.width / float(popup.height)
        target_w = int(target_h * aspect)
        popup = popup.resize((target_w, target_h), Image.Resampling.LANCZOS)
        
        px = w - target_w - 90
        py = 55
        
        # Soft mockup shadow
        shadow = Image.new("RGBA", (target_w + 50, target_h + 50), (0, 0, 0, 0))
        s_draw = ImageDraw.Draw(shadow)
        s_draw.rounded_rectangle([15, 15, target_w + 35, target_h + 35], radius=24, fill=(0, 0, 0, 180))
        shadow = shadow.filter(ImageFilter.GaussianBlur(20))
        canvas.paste(shadow, (px - 25, py - 20), shadow)
        
        # Outline glow around popup
        glow_box = Image.new("RGBA", (target_w + 10, target_h + 10), (0, 0, 0, 0))
        gb_draw = ImageDraw.Draw(glow_box)
        gb_draw.rounded_rectangle([2, 2, target_w + 7, target_h + 7], radius=22, outline=(34, 197, 94, 150), width=3)
        glow_box = glow_box.filter(ImageFilter.GaussianBlur(4))
        canvas.paste(glow_box, (px - 5, py - 5), glow_box)
        
        # Mask rounded corners on popup
        mask = Image.new("L", (target_w, target_h), 0)
        m_draw = ImageDraw.Draw(mask)
        m_draw.rounded_rectangle([0, 0, target_w, target_h], radius=20, fill=255)
        
        canvas.paste(popup, (px, py), mask)
        
        # Floating badge pill over popup
        float_w, float_h = 240, 36
        fl_x = px - 25
        fl_y = py + target_h - 45
        draw_rounded_pill(draw, [fl_x, fl_y, fl_x + float_w, fl_y + float_h], fill=(21, 128, 61), outline=(34, 197, 94), width=2, radius=18)
        f_float = get_font(13, bold=True)
        draw.text((fl_x + 18, fl_y + 8), "⚡ 5 Active Drops Available", fill=(255, 255, 255), font=f_float)
    
    # Ensure strict 24-bit RGB (no alpha)
    final_img = canvas.convert("RGB")
    out_path = os.path.join(BASE_DIR, "promo_marquee_tile.png")
    final_img.save(out_path, format="PNG")
    print(f"Created marquee tile: {out_path} ({final_img.size}, mode={final_img.mode})")
    return out_path

if __name__ == "__main__":
    generate_small_tile()
    generate_marquee_tile()

