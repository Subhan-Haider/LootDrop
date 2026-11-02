import os
import math
from PIL import Image, ImageDraw, ImageFont, ImageFilter

def create_banner(width, height, is_mobile=False):
    scale = height / 128.0

    # 1. Base Dark Canvas
    im = Image.new("RGBA", (width, height), (10, 13, 20, 255))
    draw = ImageDraw.Draw(im)

    # 2. Multi-stop smooth atmospheric gradient
    # Left: Cyber Emerald glow (#062a1e) matching LootOps Green Box
    # Center: Deep Midnight (#0c1017)
    # Right: Dark Violet/Indigo (#190e2e)
    for x in range(width):
        t = x / width
        if t < 0.4:
            f = t / 0.4
            r = int(8 * (1 - f) + 12 * f)
            g = int(38 * (1 - f) + 16 * f)
            b = int(28 * (1 - f) + 24 * f)
        elif t < 0.75:
            f = (t - 0.4) / 0.35
            r = int(12 * (1 - f) + 24 * f)
            g = int(16 * (1 - f) + 14 * f)
            b = int(24 * (1 - f) + 38 * f)
        else:
            f = (t - 0.75) / 0.25
            r = int(24 * (1 - f) + 32 * f)
            g = int(14 * (1 - f) + 16 * f)
            b = int(38 * (1 - f) + 48 * f)
        draw.line([(x, 0), (x, height)], fill=(r, g, b, 255))

    # 3. Glowing atmospheric light orbs (diffused via separate layer & alpha_composite)
    glow_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow_layer)

    # Emerald aura on the left behind the logo
    glow_draw.ellipse(
        [(-int(height * 0.2), -int(height * 0.3)), (int(height * 2.2), int(height * 1.3))],
        fill=(16, 185, 129, 70)
    )
    # Royal violet aura on the far right
    glow_draw.ellipse(
        [(width - int(height * 2.5), -int(height * 0.4)), (width + int(height * 0.5), int(height * 1.4))],
        fill=(139, 92, 246, 60)
    )
    # Soft cyan beam in center
    glow_draw.ellipse(
        [(int(width * 0.45), -int(height * 0.5)), (int(width * 0.65), int(height * 1.5))],
        fill=(6, 182, 212, 35)
    )

    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=int(22 * scale)))
    im = Image.alpha_composite(im, glow_layer)

    # 4. Futuristic subtle angled tech grid lines (Gamer aesthetic)
    grid_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    grid_draw = ImageDraw.Draw(grid_layer)
    spacing = int(24 * scale)
    for x_step in range(-height, width + height, spacing):
        grid_draw.line([(x_step, 0), (x_step + height, height)], fill=(255, 255, 255, 6), width=1)
        grid_draw.line([(x_step, height), (x_step + height, 0)], fill=(255, 255, 255, 6), width=1)
    im = Image.alpha_composite(im, grid_layer)
    draw = ImageDraw.Draw(im)

    # 5. Sleek top and bottom glowing neon lines
    for i in range(width):
        t = i / width
        alpha = int(140 * math.sin(t * math.pi))
        # Top line: Emerald to Cyan
        r = int(16 * (1 - t) + 6 * t)
        g = int(185 * (1 - t) + 182 * t)
        b = int(129 * (1 - t) + 212 * t)
        draw.point((i, 0), fill=(r, g, b, alpha))
        if scale >= 1.5:
            draw.point((i, 1), fill=(r, g, b, alpha // 2))

        # Bottom line: Cyan to Purple
        br = int(6 * (1 - t) + 139 * t)
        bg = int(182 * (1 - t) + 92 * t)
        bb = int(212 * (1 - t) + 246 * t)
        draw.point((i, height - 1), fill=(br, bg, bb, int(alpha * 0.85)))
        if scale >= 1.5:
            draw.point((i, height - 2), fill=(br, bg, bb, int(alpha * 0.4)))

    # 6. Fonts setup
    font_bold_path = "C:/Windows/Fonts/segoeuib.ttf"
    font_reg_path = "C:/Windows/Fonts/segoeui.ttf"
    if not os.path.exists(font_bold_path):
        font_bold_path = "C:/Windows/Fonts/arialbd.ttf"
        font_reg_path = "C:/Windows/Fonts/arial.ttf"

    title_size = int(38 * scale)
    sub_size = int(15 * scale)
    badge_size = int(13 * scale)

    title_font = ImageFont.truetype(font_bold_path, title_size)
    sub_font = ImageFont.truetype(font_bold_path, sub_size)
    badge_font = ImageFont.truetype(font_bold_path, badge_size)

    # 7. Prepare Logo
    logo_size = int(88 * scale)
    logo_y = (height - logo_size) // 2

    logo_path = 'public/brand-icon-full.png'
    if not os.path.exists(logo_path):
        logo_path = 'public/icon-512.png'

    if os.path.exists(logo_path):
        logo_raw = Image.open(logo_path).convert("RGBA")
        logo_thumb = logo_raw.resize((logo_size, logo_size), Image.Resampling.LANCZOS)
        
        corner_r = int(18 * scale)
        mask = Image.new("L", (logo_size, logo_size), 0)
        mask_draw = ImageDraw.Draw(mask)
        mask_draw.rounded_rectangle([(0, 0), (logo_size, logo_size)], radius=corner_r, fill=255)

        # Glow behind logo
        glow_pad = int(16 * scale)
        logo_glow = Image.new("RGBA", (logo_size + glow_pad * 2, logo_size + glow_pad * 2), (0, 0, 0, 0))
        lg_draw = ImageDraw.Draw(logo_glow)
        lg_draw.rounded_rectangle(
            [(glow_pad // 2, glow_pad // 2), (logo_size + glow_pad * 3 // 2, logo_size + glow_pad * 3 // 2)],
            radius=corner_r + int(4 * scale),
            fill=(16, 185, 129, 140)
        )
        logo_glow = logo_glow.filter(ImageFilter.GaussianBlur(radius=int(8 * scale)))

    if is_mobile:
        # MOBILE LAYOUT (1080 x 128 / 2160 x 256)
        # Centered in the Mobile Safe Zone so it is never cropped by Reddit app on any phone width
        content_w = logo_size + int(20 * scale) + int(340 * scale)
        start_x = (width - content_w) // 2

        # Draw logo glow & logo
        im.alpha_composite(logo_glow, (start_x - glow_pad, logo_y - glow_pad))
        im.paste(logo_thumb, (start_x, logo_y), mask)

        # Clean glowing border around logo
        border_box = [(start_x, logo_y), (start_x + logo_size, logo_y + logo_size)]
        draw.rounded_rectangle(border_box, radius=corner_r, outline=(52, 211, 153, 180), width=max(1, int(1.5 * scale)))

        # Text group
        text_x = start_x + logo_size + int(20 * scale)
        t_y = int(24 * scale)
        
        # Title drop shadow & text
        draw.text((text_x + 2, t_y + 2), "LOOTOPS", font=title_font, fill=(0, 0, 0, 200))
        draw.text((text_x, t_y), "LOOTOPS", font=title_font, fill=(255, 255, 255, 255))

        # Subtitle
        s_y = t_y + title_size + int(4 * scale)
        draw.text((text_x, s_y), "100% FREE PC GAMES & ALERTS", font=sub_font, fill=(52, 211, 153, 255))

    else:
        # DESKTOP LAYOUT (1072 x 128 / 2144 x 256)
        start_x = int(36 * scale)

        # Draw logo glow & logo
        im.alpha_composite(logo_glow, (start_x - glow_pad, logo_y - glow_pad))
        im.paste(logo_thumb, (start_x, logo_y), mask)

        # Logo border
        border_box = [(start_x, logo_y), (start_x + logo_size, logo_y + logo_size)]
        draw.rounded_rectangle(border_box, radius=corner_r, outline=(52, 211, 153, 180), width=max(1, int(1.5 * scale)))

        # Text group
        text_x = start_x + logo_size + int(20 * scale)
        t_y = int(24 * scale)

        # Title with drop shadow
        draw.text((text_x + 2, t_y + 2), "LOOTOPS", font=title_font, fill=(0, 0, 0, 200))
        draw.text((text_x, t_y), "LOOTOPS", font=title_font, fill=(255, 255, 255, 255))

        # Subtitle
        s_y = t_y + title_size + int(4 * scale)
        draw.text((text_x, s_y), "VERIFIED 100% FREE PC GAMES ALERT", font=sub_font, fill=(52, 211, 153, 255))

        # Right side: 3 beautifully styled badges with dark slate solid pill backgrounds and bright glowing borders
        badges = [
            ("EPIC GAMES & STEAM", (15, 23, 42, 255), (52, 211, 153, 255), (167, 243, 208, 255)),
            ("100% OFF TO KEEP", (15, 23, 42, 255), (56, 189, 248, 255), (186, 230, 253, 255)),
            ("lootops.me", (15, 23, 42, 255), (167, 139, 250, 255), (233, 213, 255, 255)),
        ]

        # Calculate positions from right
        curr_x = width - int(36 * scale)
        badge_pad_x = int(16 * scale)
        badge_pad_y = int(8 * scale)

        for text, bg_col, border_col, text_col in reversed(badges):
            bbox = badge_font.getbbox(text)
            text_w = bbox[2] - bbox[0]
            text_h = bbox[3] - bbox[1]
            bw = text_w + badge_pad_x * 2
            bh = text_h + badge_pad_y * 2
            bx = curr_x - bw
            by = (height - bh) // 2

            draw.rounded_rectangle([(bx, by), (bx + bw, by + bh)], radius=bh // 2, fill=bg_col, outline=border_col, width=max(1, int(1.5 * scale)))
            draw.text((bx + badge_pad_x, by + int(5 * scale)), text, font=badge_font, fill=text_col)
            curr_x = bx - int(12 * scale)

    return im

def main():
    out_dir = "public/reddit"
    os.makedirs(out_dir, exist_ok=True)

    # 1. Desktop Standard Banner (1072 x 128)
    banner_desktop = create_banner(1072, 128, is_mobile=False)
    banner_desktop.save(os.path.join(out_dir, "reddit_banner_desktop_1072x128.png"), "PNG", optimize=True)

    # 2. Desktop 2x HD Banner (2144 x 256)
    banner_desktop_hd = create_banner(2144, 256, is_mobile=False)
    banner_desktop_hd.save(os.path.join(out_dir, "reddit_banner_desktop_2144x256.png"), "PNG", optimize=True)

    # 3. Mobile Standard Banner (1080 x 128)
    banner_mobile = create_banner(1080, 128, is_mobile=True)
    banner_mobile.save(os.path.join(out_dir, "reddit_banner_mobile_1080x128.png"), "PNG", optimize=True)

    # 4. Mobile 2x HD Banner (2160 x 256)
    banner_mobile_hd = create_banner(2160, 256, is_mobile=True)
    banner_mobile_hd.save(os.path.join(out_dir, "reddit_banner_mobile_2160x256.png"), "PNG", optimize=True)

    print("All banners generated successfully!")

if __name__ == "__main__":
    main()
