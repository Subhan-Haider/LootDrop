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

def create_shadow_layer(width, height, radius=18, blur=28, color=(0, 0, 0, 70)):
    shadow = Image.new("RGBA", (width + blur * 2, height + blur * 2), (0, 0, 0, 0))
    s_draw = ImageDraw.Draw(shadow)
    s_draw.rounded_rectangle([blur, blur + 6, blur + width, blur + height + 6], radius=radius, fill=color)
    return shadow.filter(ImageFilter.GaussianBlur(blur // 2))

def rounded_image(img, radius=16):
    mask = Image.new("L", img.size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle([0, 0, img.width, img.height], radius=radius, fill=255)
    result = Image.new("RGBA", img.size, (0, 0, 0, 0))
    result.paste(img, (0, 0), mask=mask)
    return result

def draw_bullet(draw, x, y, text, font, check_color=(21, 128, 61), text_color=(15, 23, 42)):
    # Draw check circle
    r = 11
    draw.ellipse([x, y + 2, x + r*2, y + r*2 + 2], fill=check_color)
    # Checkmark
    draw.line([x + 6, y + 13, x + 10, y + 17], fill=(255, 255, 255), width=2)
    draw.line([x + 10, y + 17, x + 16, y + 9], fill=(255, 255, 255), width=2)
    draw.text((x + 32, y + 3), text, fill=text_color, font=font)

def build_screenshot_1():
    # Light theme: Active Missions
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (248, 250, 252, 255))
    draw = ImageDraw.Draw(canvas)

    # Soft ambient mint glow in top-left and right
    glow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(glow)
    g_draw.ellipse([WIDTH - 500, 50, WIDTH + 300, 750], fill=(21, 128, 61, 18))
    g_draw.ellipse([-100, -100, 500, 500], fill=(21, 128, 61, 14))
    glow = glow.filter(ImageFilter.GaussianBlur(80))
    canvas.paste(glow, (0, 0), glow)

    # Grid lines / subtle tech dots
    for x in range(40, WIDTH, 48):
        for y in range(40, HEIGHT, 48):
            draw.point((x, y), fill=(226, 232, 240, 140))

    # Left content box
    lx = 80
    ly = 130

    # Tag pill
    tag_text = "● 100% FREE TO KEEP"
    f_tag = get_font(13, bold=True)
    draw.rounded_rectangle([lx, ly, lx + 180, ly + 28], radius=14, fill=(240, 253, 244), outline=(187, 247, 208), width=1)
    draw.text((lx + 14, ly + 6), tag_text, fill=(21, 128, 61), font=f_tag)

    # Main Heading
    f_title = get_font(44, bold=True)
    draw.text((lx, ly + 46), "Track Every Free Game\non Epic & Steam", fill=(15, 23, 42), font=f_title, spacing=10)

    # Subtitle
    f_sub = get_font(18, bold=False)
    sub_text = "Never miss a limited-time giveaway. Live countdowns,\ninstant claim links, and real-time vault radar."
    draw.text((lx, ly + 175), sub_text, fill=(100, 116, 139), font=f_sub, spacing=8)

    # Feature Bullets
    f_bullet = get_font(16, bold=True)
    draw_bullet(draw, lx, ly + 265, "Verified Epic Games Store & Steam free drops", f_bullet)
    draw_bullet(draw, lx, ly + 310, "Real-time $0.00 limited-time giveaway alerts", f_bullet)
    draw_bullet(draw, lx, ly + 355, "Live countdown timers so you never miss out", f_bullet)

    # Brand badge at bottom
    f_brand = get_font(14, bold=True)
    draw.rounded_rectangle([lx, ly + 440, lx + 290, ly + 478], radius=10, fill=(255, 255, 255), outline=(226, 232, 240), width=1)
    draw.text((lx + 16, ly + 449), "💎 LootOps • lootops.me", fill=(21, 128, 61), font=f_brand)
    f_studio = get_font(13, bold=False)
    draw.text((lx + 175, ly + 450), "Built by S. Tech", fill=(148, 163, 184), font=f_studio)

    # Right: Mockup Image (1.png)
    crop_path = os.path.join("Chrome extension", "screenshorts", "1.png")
    if os.path.exists(crop_path):
        crop = Image.open(crop_path).convert("RGBA")
        # Resize to crisp presentation size
        target_h = 620
        ratio = target_h / crop.height
        target_w = int(crop.width * ratio)
        crop = crop.resize((target_w, target_h), Image.Resampling.LANCZOS)
        crop_rounded = rounded_image(crop, radius=18)

        # Draw frame shadow
        mx = WIDTH - target_w - 90
        my = (HEIGHT - target_h) // 2
        shadow = create_shadow_layer(target_w, target_h, radius=18, blur=32, color=(0, 0, 0, 45))
        canvas.paste(shadow, (mx - 32, my - 32 + 8), shadow)

        # Outer bezel
        draw.rounded_rectangle([mx - 2, my - 2, mx + target_w + 2, my + target_h + 2], radius=20, fill=(255, 255, 255), outline=(226, 232, 240), width=1)
        canvas.paste(crop_rounded, (mx, my), crop_rounded)

    out_path = os.path.join("Chrome extension", "screenshorts", "screenshot_1.png")
    canvas.save(out_path, "PNG")
    print(f"Saved {out_path}")

def build_screenshot_2():
    # Settings view (2.png)
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (248, 250, 252, 255))
    draw = ImageDraw.Draw(canvas)

    # Soft ambient glow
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

    tag_text = "● TACTICAL SYSTEM SETTINGS"
    f_tag = get_font(13, bold=True)
    draw.rounded_rectangle([lx, ly, lx + 225, ly + 28], radius=14, fill=(240, 253, 244), outline=(187, 247, 208), width=1)
    draw.text((lx + 14, ly + 6), tag_text, fill=(21, 128, 61), font=f_tag)

    f_title = get_font(44, bold=True)
    draw.text((lx, ly + 46), "Smart App Badge &\nInstant Intel Alerts", fill=(15, 23, 42), font=f_title, spacing=10)

    f_sub = get_font(18, bold=False)
    sub_text = "Track active drops right on your browser toolbar.\nToggle notifications, daylight mode, and cloud sync."
    draw.text((lx, ly + 175), sub_text, fill=(100, 116, 139), font=f_sub, spacing=8)

    f_bullet = get_font(16, bold=True)
    draw_bullet(draw, lx, ly + 265, "Live toolbar badge shows active giveaway count", f_bullet)
    draw_bullet(draw, lx, ly + 310, "Instant notifications when new free loot drops", f_bullet)
    draw_bullet(draw, lx, ly + 355, "One-click manual giveaway vault synchronization", f_bullet)

    f_brand = get_font(14, bold=True)
    draw.rounded_rectangle([lx, ly + 440, lx + 290, ly + 478], radius=10, fill=(255, 255, 255), outline=(226, 232, 240), width=1)
    draw.text((lx + 16, ly + 449), "⚡ Sync Engine • lootops.me", fill=(21, 128, 61), font=f_brand)
    f_studio = get_font(13, bold=False)
    draw.text((lx + 205, ly + 450), "Fast & Silent", fill=(148, 163, 184), font=f_studio)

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
        shadow = create_shadow_layer(target_w, target_h, radius=18, blur=32, color=(0, 0, 0, 45))
        canvas.paste(shadow, (mx - 32, my - 32 + 8), shadow)

        draw.rounded_rectangle([mx - 2, my - 2, mx + target_w + 2, my + target_h + 2], radius=20, fill=(255, 255, 255), outline=(226, 232, 240), width=1)
        canvas.paste(crop_rounded, (mx, my), crop_rounded)

    out_path = os.path.join("Chrome extension", "screenshorts", "screenshot_2.png")
    canvas.save(out_path, "PNG")
    print(f"Saved {out_path}")

def build_screenshot_3():
    # Dark mode (3.png)
    canvas = Image.new("RGBA", (WIDTH, HEIGHT), (11, 15, 25, 255))
    draw = ImageDraw.Draw(canvas)

    # Emerald glow behind card
    glow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(glow)
    g_draw.ellipse([WIDTH - 520, 50, WIDTH + 200, 750], fill=(16, 185, 129, 35))
    g_draw.ellipse([100, 400, 600, 900], fill=(16, 185, 129, 20))
    glow = glow.filter(ImageFilter.GaussianBlur(90))
    canvas.paste(glow, (0, 0), glow)

    # Tech grid
    for x in range(40, WIDTH, 48):
        for y in range(40, HEIGHT, 48):
            draw.point((x, y), fill=(30, 41, 59, 120))

    lx = 80
    ly = 130

    tag_text = "● STUDIO OBSIDIAN DARK MODE"
    f_tag = get_font(13, bold=True)
    draw.rounded_rectangle([lx, ly, lx + 235, ly + 28], radius=14, fill=(16, 185, 129, 25), outline=(16, 185, 129, 90), width=1)
    draw.text((lx + 14, ly + 6), tag_text, fill=(16, 185, 129), font=f_tag)

    f_title = get_font(44, bold=True)
    draw.text((lx, ly + 46), "Follows Your System\nTheme Automatically", fill=(248, 250, 252), font=f_title, spacing=10)

    f_sub = get_font(18, bold=False)
    sub_text = "Designed for late-night gaming sessions. High-contrast\ntactical dark interface with vivid emerald highlights."
    draw.text((lx, ly + 175), sub_text, fill=(148, 163, 184), font=f_sub, spacing=8)

    f_bullet = get_font(16, bold=True)
    draw_bullet(draw, lx, ly + 265, "Automatic System, Light, or Dark theme switching", f_bullet, check_color=(16, 185, 129), text_color=(248, 250, 252))
    draw_bullet(draw, lx, ly + 310, "High-contrast game cards with quick store links", f_bullet, check_color=(16, 185, 129), text_color=(248, 250, 252))
    draw_bullet(draw, lx, ly + 355, "Urgent color-coded countdowns before deals expire", f_bullet, check_color=(16, 185, 129), text_color=(248, 250, 252))

    f_brand = get_font(14, bold=True)
    draw.rounded_rectangle([lx, ly + 440, lx + 300, ly + 478], radius=10, fill=(20, 27, 45), outline=(30, 41, 59), width=1)
    draw.text((lx + 16, ly + 449), "🛡️ Obsidian HUD • lootops.me", fill=(16, 185, 129), font=f_brand)
    f_studio = get_font(13, bold=False)
    draw.text((lx + 215, ly + 450), "Pro Edition", fill=(148, 163, 184), font=f_studio)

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
        shadow = create_shadow_layer(target_w, target_h, radius=18, blur=36, color=(16, 185, 129, 60))
        canvas.paste(shadow, (mx - 36, my - 36 + 6), shadow)

        draw.rounded_rectangle([mx - 2, my - 2, mx + target_w + 2, my + target_h + 2], radius=20, fill=(20, 27, 45), outline=(30, 41, 59), width=1)
        canvas.paste(crop_rounded, (mx, my), crop_rounded)

    out_path = os.path.join("Chrome extension", "screenshorts", "screenshot_3.png")
    canvas.save(out_path, "PNG")
    print(f"Saved {out_path}")

if __name__ == "__main__":
    build_screenshot_1()
    build_screenshot_2()
    build_screenshot_3()
    print("All Chrome Web Store 1280x800 screenshots generated successfully!")

