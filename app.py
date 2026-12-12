import io
from flask import Flask, jsonify, render_template, request, send_file
from PIL import Image, ImageOps

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 25 * 1024 * 1024  # 25 MB limit


def _to_rgb_image(file_storage) -> Image.Image:
    """Open an uploaded image and normalize it to RGB for PDF embedding."""
    img = Image.open(file_storage.stream)
    img = ImageOps.exif_transpose(img)

    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        background = Image.new("RGB", img.size, (255, 255, 255))
        alpha_img = img.convert("RGBA")
        background.paste(alpha_img, mask=alpha_img.split()[3])
        return background

    if img.mode != "RGB":
        return img.convert("RGB")

    return img


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/convert", methods=["POST"])
def convert_images_to_pdf():
    uploaded_files = request.files.getlist("images")
    valid_files = [f for f in uploaded_files if f and f.filename]

    if not valid_files:
        return jsonify({"error": "Please upload one or more images to convert."}), 400

    rgb_images = []
    try:
        for file_item in valid_files:
            rgb_images.append(_to_rgb_image(file_item))
    except Exception as exc:
        return jsonify({"error": f"Failed to process image: {str(exc)}"}), 400

    pdf_buffer = io.BytesIO()
    first_page = rgb_images[0]
    remaining_pages = rgb_images[1:]
    first_page.save(
        pdf_buffer,
        format="PDF",
        save_all=True,
        append_images=remaining_pages,
        resolution=150.0,
    )
    pdf_buffer.seek(0)

    return send_file(
        pdf_buffer,
        mimetype="application/pdf",
        as_attachment=True,
        download_name="converted_images.pdf",
    )


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
