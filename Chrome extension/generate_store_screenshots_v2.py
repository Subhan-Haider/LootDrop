import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

WIDTH = 1280
HEIGHT = 800

def get_font(size, bold=False):
    font_name = "segoeuib.ttf" if bold else "segoeui.ttf"
    try:
        return ImageFont.truetype(font_name, size)
    except:
        return ImageFont.load_default()

def create_multi_shadow(width, height, radius=18):
    # Studio multi-layer realistic drop shadow (neutral charcoal, Apple-style)
    padding = 60
    base = Image.new("RGBA", (width + padding * 2, height + padding * 2), (0, 0, 0, 0))
    
    # Layer 1: Wide diffused ambient shadow
    l1 = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d1 = ImageDraw.Draw(l1)
    d1.rounded_rectangle([padding, padding + 18, padding + width, padding + height + 18], radius=radius, fill=(15, 23, 42, 45))
    l1 = l1.filter(ImageFilter.GaussianBlur(28))
    
    # Layer 2: Focused direct elevation shadow
    l2 = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d2 = ImageDraw.Draw(l2)
    d2.rounded_rectangle([padding, padding + 8, padding + width, padding + height + 8], radius=radius, fill=(15, 23, 42, 65))
    l2 = l2.filter(ImageFilter.GaussianBlur(12))
    
    # Composite
    base = Image.alpha_composite(base, l1)
    base = Image.alpha_composite(base, l2)
    return base, padding

def create_dark_multi_shadow(width, height, radius=18):
    # Dark canvas elevation: deep black shadow with very subtle soft emerald ambient halo
    padding = 70
    base = Image.new("RGBA", (width + padding * 2, height + padding * 2), (0, 0, 0, 0))
    
    # Layer 1: Soft diffuse emerald ambient backlight (subtle, 10% opacity)
    l1 = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d1 = ImageDraw.Draw(l1)
    d1.rounded_rectangle([padding - 8, padding - 8, padding + width + 8, padding + height + 8], radius=radius + 4, fill=(16, 185, 129, 22))
    l1 = l1.filter(ImageFilter.GaussianBlur(36))
    
    # Layer 2: Deep black drop shadow
    l2 = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d2 = ImageDraw.Draw(l2)
    d2.rounded_rectangle([padding, padding + 14, padding + width, padding + height + 14], radius=radius, fill=(0, 0, 0, 160))
    l2 = l2.filter(ImageFilter.GaussianBlur(24))
    
    base = Image.alpha_composite(base, l1)
    base = Image.alpha_composite(base, l2)
    return base, padding

def rounded_image(img, radius=18):
    mask = Image.new("L", img.size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle([0, 0, img.width, img.height], radius=radius, fill=255)
    result = Image.new("RGBA", img.size, (0, 0, 0, 0))
    result.paste(img, (0, 0), mask=mask)
    return result

def draw_bullet(draw, x, y, text, font, check_color=(21, 128, 61), text_color=(15, 23, 42)):
    r = 11
    # Check circle
    draw.ellipse([x, y + 2, x + r*2, y + r*2 + 2], fill=check_color)
    # Checkmark lines
    draw.line([x + 6, y + 13, x + 10, y + 17], fill=(255, 255, 255), width=2)
    draw.line([x + 10, y + 17, x + 16, y + 9], fill=(255, 255, 255), width=2)
    draw.text((x + 32, y + 3), text, fill=text_color, font=font)

def paste_logo_badge(canvas, draw, x, y, title_text, sub_text, is_dark=False):
    # Draws a clean badge pill with real logo icon (no tofu emoji box!)
    bg_color = (15, 23, 42, 220) if is_dark else (255, 255, 255, 255)
    border_color = (30, 41, 59, 255) if is_dark else (226, 232, 240, 255)
    title_color = (52, 211, 153) if is_dark else (21, 128, 61)
    sub_color = (148, 163, 184)
    
    f_title = get_font(14, bold=True)
    f_sub = get_font(13, bold=False)
    
    pill_w = 320
    pill_h = 42
    draw.rounded_rectangle([x, y, x + pill_w, y + pill_h], radius=12, fill=bg_color, outline=border_color, width=1)
    
    # Try loading real logo.png
    logo_path = os.path.join("Chrome extension", "popup", "logo.png")
    if os.path.exists(logo_path):
        try:
            logo = Image.open(logo_path).convert("RGBA").resize((22, 22), Image.Resampling.LANCZOS)
            canvas.paste(logo, (x + 12, y + 10), logo)
        except:
            # Fallback emerald circle
            draw.ellipse([x + 14, y + 14, x + 26, y + 26], fill=title_color)
    else:
        draw.ellipse([x + 14, y + 14, x + 26, y + 26], fill=title_color)
    
    draw.text((x + 42, y + 11), title_text, fill=title_color, font=f_title)
    draw.text((x + 190, y + 12), sub_text, fill=sub_color, font=f_sub)

def build_screenshot_1():
    # Light theme: Active Missions
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (248, 250, 252, 255))
    draw = ImageDraw.Draw(canvas)

    # Ambient glow
    glow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(glow)
    g_draw.ellipse([WIDTH - 500, 50, WIDTH + 300, 750], fill=(21, 128, 61, 18))
    g_draw.ellipse([-100, -100, 500, 500], fill=(21, 128, 61, 14))
    glow = glow.filter(ImageFilter.GaussianBlur(80))
    canvas.paste(glow, (0, 0), glow)

    # Tech grid dots
    for x in range(40, WIDTH, 48):
        for y in range(40, HEIGHT, 48):
            draw.point((x, y), fill=(226, 232, 240, 140))

    lx = 80
    ly = 130

    # Tag pill
    draw.rounded_rectangle([lx, ly, lx + 180, ly + 28], radius=14, fill=(240, 253, 244), outline=(187, 247, 208), width=1)
    draw.text((lx + 14, ly + 6), "● 100% FREE TO KEEP", fill=(21, 128, 61), font=get_font(13, bold=True))

    # Main Heading
    draw.text((lx, ly + 46), "Track Every Free Game\non Epic & Steam", fill=(15, 23, 42), font=get_font(44, bold=True), spacing=10)

    # Subtitle
    sub_text = "Never miss a limited-time giveaway. Live countdowns,\ninstant claim links, and real-time vault radar."
    draw.text((lx, ly + 175), sub_text, fill=(100, 116, 139), font=get_font(18, bold=False), spacing=8)

    # Bullets
    f_bullet = get_font(16, bold=True)
    draw_bullet(draw, lx, ly + 265, "Verified Epic Games Store & Steam free drops", f_bullet)
    draw_bullet(draw, lx, ly + 310, "Real-time $0.00 limited-time giveaway alerts", f_bullet)
    draw_bullet(draw, lx, ly + 355, "Live countdown timers so you never miss out", f_bullet)

    # Brand badge at bottom (clean, no tofu)
    paste_logo_badge(canvas, draw, lx, ly + 440, "LootOps • lootops.me", "Built by S. Tech", is_dark=False)

    # Mockup
    crop_path = os.path.join("Chrome extension", "screenshorts", "1.png")
    if os.path.exists(crop_path):
        crop = Image.open(crop_path).convert("RGBA")
        target_h = 620
        ratio = target_h / crop.height
        target_w = int(crop.width * ratio)
        crop = crop.resize((target_w, target_h), Image.Resampling.LANCZOS)
        crop_rounded = rounded_image(crop, radius=18)

        mx = WIDTH - target_w - 90
        my = (HEIGHT - target_h) // 2
        shadow, pad = create_multi_shadow(target_w, target_h, radius=18)
        canvas.paste(shadow, (mx - pad, my - pad), shadow)

        # Crisp bezel
        draw.rounded_rectangle([mx - 1, my - 1, mx + target_w + 1, my + target_h + 1], radius=19, fill=(255, 255, 255), outline=(226, 232, 240), width=1)
        canvas.paste(crop_rounded, (mx, my), crop_rounded)

    out_path = os.path.join("Chrome extension", "screenshorts", "screenshot_1.png")
    canvas.save(out_path, "PNG")
    print(f"Saved {out_path}")

def build_screenshot_2():
    # Settings view
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (248, 250, 252, 255))
    draw = ImageDraw.Draw(canvas)

    glow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(glow)
    g_draw.ellipse([WIDTH - 500, 60, WIDTH + 300, 750], fill=(21, 128, 61, 22))
    g_draw.ellipse([-100, -100, 500, 500], fill=(59, 130, 246, 12))
    glow = glow.filter(ImageFilter.GaussianBlur(80))
    canvas.paste(glow, (0, 0), glow)

    for x in range(40, WIDTH, 48):
        for y in range(40, HEIGHT, 48):
            draw.point((x, y), fill=(226, 232, 240, 140))

    lx = 80
    ly = 130

    draw.rounded_rectangle([lx, ly, lx + 230, ly + 28], radius=14, fill=(240, 253, 244), outline=(187, 247, 208), width=1)
    draw.text((lx + 14, ly + 6), "● TACTICAL SYSTEM SETTINGS", fill=(21, 128, 61), font=get_font(13, bold=True))

    draw.text((lx, ly + 46), "Smart App Badge &\nInstant Intel Alerts", fill=(15, 23, 42), font=get_font(44, bold=True), spacing=10)

    sub_text = "Track active drops right on your browser toolbar.\nToggle notifications, daylight mode, and cloud sync."
    draw.text((lx, ly + 175), sub_text, fill=(100, 116, 139), font=get_font(18, bold=False), spacing=8)

    f_bullet = get_font(16, bold=True)
    draw_bullet(draw, lx, ly + 265, "Live toolbar badge shows active giveaway count", f_bullet)
    draw_bullet(draw, lx, ly + 310, "Instant notifications when new free loot drops", f_bullet)
    draw_bullet(draw, lx, ly + 355, "One-click manual giveaway vault synchronization", f_bullet)

    paste_logo_badge(canvas, draw, lx, ly + 440, "Sync Engine • lootops.me", "Fast & Silent", is_dark=False)

    crop_path = os.path.join("Chrome extension", "screenshorts", "2.png")
    if os.path.exists(crop_path):
        crop = Image.open(crop_path).convert("RGBA")
        target_h = 580
        ratio = target_h / crop.height
        target_w = int(crop.width * ratio)
        crop = crop.resize((target_w, target_h), Image.Resampling.LANCZOS)
        crop_rounded = rounded_image(crop, radius=18)

        mx = WIDTH - target_w - 90
        my = (HEIGHT - target_h) // 2
        shadow, pad = create_multi_shadow(target_w, target_h, radius=18)
        canvas.paste(shadow, (mx - pad, my - pad), shadow)

        draw.rounded_rectangle([mx - 1, my - 1, mx + target_w + 1, my + target_h + 1], radius=19, fill=(255, 255, 255), outline=(226, 232, 240), width=1)
        canvas.paste(crop_rounded, (mx, my), crop_rounded)

    out_path = os.path.join("Chrome extension", "screenshorts", "screenshot_2.png")
    canvas.save(out_path, "PNG")
    print(f"Saved {out_path}")

def build_screenshot_3_studio_contrast():
    # Option A: Studio Slate Contrast (Matches 1 & 2 background, high contrast dark popup)
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (248, 250, 252, 255))
    draw = ImageDraw.Draw(canvas)

    # Ambient glow
    glow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(glow)
    g_draw.ellipse([WIDTH - 500, 50, WIDTH + 300, 750], fill=(21, 128, 61, 20))
    g_draw.ellipse([-100, -100, 500, 500], fill=(16, 185, 129, 14))
    glow = glow.filter(ImageFilter.GaussianBlur(80))
    canvas.paste(glow, (0, 0), glow)

    # Tech grid dots
    for x in range(40, WIDTH, 48):
        for y in range(40, HEIGHT, 48):
            draw.point((x, y), fill=(226, 232, 240, 140))

    lx = 80
    ly = 130

    # Tag pill
    draw.rounded_rectangle([lx, ly, lx + 235, ly + 28], radius=14, fill=(240, 253, 244), outline=(187, 247, 208), width=1)
    draw.text((lx + 14, ly + 6), "● TACTICAL OBSIDIAN DARK MODE", fill=(21, 128, 61), font=get_font(13, bold=True))

    # Headline
    draw.text((lx, ly + 46), "Tactical Dark Mode\nBuilt for Night Gaming", fill=(15, 23, 42), font=get_font(44, bold=True), spacing=10)

    # Subtitle
    sub_text = "Designed for late-night gaming sessions. High-contrast\nObsidian interface with vivid emerald tags and zero glare."
    draw.text((lx, ly + 175), sub_text, fill=(100, 116, 139), font=get_font(18, bold=False), spacing=8)

    # Bullets
    f_bullet = get_font(16, bold=True)
    draw_bullet(draw, lx, ly + 265, "Automatic System, Light, or Dark theme switching", f_bullet)
    draw_bullet(draw, lx, ly + 310, "High-contrast game cards with quick store claim links", f_bullet)
    draw_bullet(draw, lx, ly + 355, "Urgent color-coded countdowns before deals expire", f_bullet)

    # Brand badge at bottom (clean, no tofu)
    paste_logo_badge(canvas, draw, lx, ly + 440, "Obsidian HUD • lootops.me", "Night Edition", is_dark=False)

    # Mockup
    crop_path = os.path.join("Chrome extension", "screenshorts", "3.png")
    if os.path.exists(crop_path):
        crop = Image.open(crop_path).convert("RGBA")
        target_h = 620
        ratio = target_h / crop.height
        target_w = int(crop.width * ratio)
        crop = crop.resize((target_w, target_h), Image.Resampling.LANCZOS)
        crop_rounded = rounded_image(crop, radius=18)

        mx = WIDTH - target_w - 90
        my = (HEIGHT - target_h) // 2

        # High-end realistic drop shadow for dark element on light canvas
        shadow, pad = create_multi_shadow(target_w, target_h, radius=18)
        canvas.paste(shadow, (mx - pad, my - pad), shadow)

        # Crisp dark bezel with sleek inner highlight
        draw.rounded_rectangle([mx - 2, my - 2, mx + target_w + 2, my + target_h + 2], radius=20, fill=(11, 15, 25), outline=(30, 41, 59), width=1)
        canvas.paste(crop_rounded, (mx, my), crop_rounded)

    out_path = os.path.join("Chrome extension", "screenshorts", "screenshot_3.png")
    canvas.save(out_path, "PNG")
    print(f"Saved Studio Contrast to {out_path}")

def build_screenshot_3_midnight_cyber():
    # Option B: Midnight Pro Obsidian (Luxury dark gamer backdrop)
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (9, 13, 22, 255))
    draw = ImageDraw.Draw(canvas)

    # Soft ambient radial glows
    glow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(glow)
    # Subtle emerald ambient halo behind mockup
    g_draw.ellipse([WIDTH - 550, 60, WIDTH + 150, 740], fill=(16, 185, 129, 28))
    # Soft deep navy secondary accent
    g_draw.ellipse([-50, 200, 500, 750], fill=(30, 58, 138, 20))
    glow = glow.filter(ImageFilter.GaussianBlur(95))
    canvas.paste(glow, (0, 0), glow)

    # Tech grid dots (delicate slate)
    for x in range(40, WIDTH, 48):
        for y in range(40, HEIGHT, 48):
            draw.point((x, y), fill=(30, 41, 59, 140))

    lx = 80
    ly = 130

    # Tag pill
    draw.rounded_rectangle([lx, ly, lx + 235, ly + 28], radius=14, fill=(16, 185, 129, 30), outline=(16, 185, 129, 100), width=1)
    draw.text((lx + 14, ly + 6), "● TACTICAL OBSIDIAN DARK MODE", fill=(52, 211, 153), font=get_font(13, bold=True))

    # Headline (crisp pure white)
    draw.text((lx, ly + 46), "Tactical Dark Mode\nBuilt for Night Gaming", fill=(255, 255, 255), font=get_font(44, bold=True), spacing=10)

    # Subtitle (readable cool slate)
    sub_text = "Designed for late-night gaming sessions. High-contrast\nObsidian interface with vivid emerald tags and zero glare."
    draw.text((lx, ly + 175), sub_text, fill=(148, 163, 184), font=get_font(18, bold=False), spacing=8)

    # Bullets (emerald checks, crisp white text)
    f_bullet = get_font(16, bold=True)
    draw_bullet(draw, lx, ly + 265, "Automatic System, Light, or Dark theme switching", f_bullet, check_color=(16, 185, 129), text_color=(248, 250, 252))
    draw_bullet(draw, lx, ly + 310, "High-contrast game cards with quick store claim links", f_bullet, check_color=(16, 185, 129), text_color=(248, 250, 252))
    draw_bullet(draw, lx, ly + 355, "Urgent color-coded countdowns before deals expire", f_bullet, check_color=(16, 185, 129), text_color=(248, 250, 252))

    # Brand badge at bottom (clean, no tofu)
    paste_logo_badge(canvas, draw, lx, ly + 440, "Obsidian HUD • lootops.me", "Night Edition", is_dark=True)

    # Mockup
    crop_path = os.path.join("Chrome extension", "screenshorts", "3.png")
    if os.path.exists(crop_path):
        crop = Image.open(crop_path).convert("RGBA")
        target_h = 620
        ratio = target_h / crop.height
        target_w = int(crop.width * ratio)
        crop = crop.resize((target_w, target_h), Image.Resampling.LANCZOS)
        crop_rounded = rounded_image(crop, radius=18)

        mx = WIDTH - target_w - 90
        my = (HEIGHT - target_h) // 2

        # Dark multi-shadow with soft ambient halo (no harsh wireframe)
        shadow, pad = create_dark_multi_shadow(target_w, target_h, radius=18)
        canvas.paste(shadow, (mx - pad, my - pad), shadow)

        # Refined subtle glass border (not a harsh green outline!)
        draw.rounded_rectangle([mx - 1, my - 1, mx + target_w + 1, my + target_h + 1], radius=19, fill=(11, 15, 25), outline=(51, 65, 85), width=1)
        canvas.paste(crop_rounded, (mx, my), crop_rounded)

    out_path = os.path.join("Chrome extension", "screenshorts", "screenshot_3_cyber_dark.png")
    canvas.save(out_path, "PNG")
    print(f"Saved Midnight Cyber to {out_path}")

if __name__ == "__main__":
    build_screenshot_1()
    build_screenshot_2()
    build_screenshot_3_studio_contrast()
    build_screenshot_3_midnight_cyber()
    print("All store screenshots generated successfully!")
