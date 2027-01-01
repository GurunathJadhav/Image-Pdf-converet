const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const queueSection = document.getElementById("queueSection");
const fileList = document.getElementById("fileList");
const fileCount = document.getElementById("fileCount");
const convertBtn = document.getElementById("convertBtn");
const statusMsg = document.getElementById("statusMsg");

const clearBtn = document.getElementById("clearBtn");
const previewBtn = document.getElementById("previewOrderButton");

let selectedFiles = [];

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function showStatus(message, type) {
  statusMsg.textContent = message;
  statusMsg.className = `status-msg ${type}`;
}

function clearStatus() {
  statusMsg.textContent = "";
  statusMsg.className = "status-msg hidden";
}

function renderQueue() {
  fileList.innerHTML = "";

  if (selectedFiles.length === 0) {
    queueSection.classList.add("hidden");
    convertBtn.disabled = true;
    return;
  }

  queueSection.classList.remove("hidden");
  convertBtn.disabled = false;
  fileCount.textContent = `${selectedFiles.length} image${selectedFiles.length > 1 ? "s" : ""} selected`;

  selectedFiles.forEach((file, index) => {
    const li = document.createElement("li");
    li.className = "file-item";

    const img = document.createElement("img");
    img.className = "file-thumb";
    img.src = URL.createObjectURL(file);
    img.alt = file.name;

    const meta = document.createElement("div");
    meta.className = "file-meta";

    const nameEl = document.createElement("div");
    nameEl.className = "file-name";
    nameEl.textContent = file.name;

    const sizeEl = document.createElement("div");
    sizeEl.className = "file-size";
    sizeEl.textContent = formatBytes(file.size);

    meta.appendChild(nameEl);
    meta.appendChild(sizeEl);
    li.appendChild(img);
    li.appendChild(meta);

    const removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.type = "button";
    removeBtn.setAttribute("aria-label", `Remove ${file.name}`);
    removeBtn.textContent = "✕";
    removeBtn.addEventListener("click", () => {
      URL.revokeObjectURL(img.src);
      selectedFiles.splice(index, 1);
      renderQueue();
    });
    li.appendChild(removeBtn);
    fileList.appendChild(li);
  });
}

function addFiles(files) {
  clearStatus();
  const imageFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));

  if (imageFiles.length === 0) {
    showStatus("Please select valid image files (PNG, JPG, WEBP, BMP, GIF).", "error");
    return;
  }

  selectedFiles = selectedFiles.concat(imageFiles);
  renderQueue();
}

dropZone.addEventListener("click", () => fileInput.click());

dropZone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener("change", (event) => {
  if (event.target.files.length > 0) {
    addFiles(event.target.files);
    fileInput.value = "";
  }
});

dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("drag-over");
});

dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("drag-over");
  if (event.dataTransfer.files.length > 0) {
    addFiles(event.dataTransfer.files);
  }
});

if (clearBtn) {
  clearBtn.addEventListener("click", () => {
    selectedFiles = [];
    renderQueue();
    clearStatus();
  });
}

if (previewBtn) {
  const previewModal = document.getElementById("previewModal");
  const previewContainer = document.getElementById("previewContainer");
  const closePreview = document.getElementById("closePreview");

  previewBtn.addEventListener("click", () => {
    if (selectedFiles.length === 0) {
      showStatus("Please upload one or more images first.", "error");
      return;
    }

    previewContainer.innerHTML = "";
    selectedFiles.forEach((file, index) => {
      const card = document.createElement("div");
      card.className = "preview-card";

      const img = document.createElement("img");
      img.src = URL.createObjectURL(file);
      img.alt = `Preview ${index + 1}`;

      const label = document.createElement("span");
      label.className = "preview-label";
      label.textContent = index + 1;

      card.appendChild(img);
      card.appendChild(label);
      previewContainer.appendChild(card);
    });

    previewModal.classList.remove("hidden");
  });

  closePreview.addEventListener("click", () => {
    previewModal.classList.add("hidden");
  });

  previewModal.addEventListener("click", (event) => {
    if (event.target === previewModal) {
      previewModal.classList.add("hidden");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !previewModal.classList.contains("hidden")) {
      previewModal.classList.add("hidden");
    }
  });
}

convertBtn.addEventListener("click", async () => {
  if (selectedFiles.length === 0) {
    showStatus("Please upload one or more images first.", "error");
    return;
  }

  clearStatus();
  convertBtn.disabled = true;
  convertBtn.querySelector(".btn-label").textContent = "Converting to PDF...";

  try {
    const formData = new FormData();
    selectedFiles.forEach((file) => formData.append("images", file));

    const response = await fetch("/convert", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || "Conversion failed.");
    }

    const pdfBlob = await response.blob();
    const downloadUrl = URL.createObjectURL(pdfBlob);
    // Resolve output filename
    let filename = "converted_images.pdf"; // default
    const filenameInput = document.getElementById("outputFilename");
    if (filenameInput) {
      let raw = filenameInput.value.trim();
      // Remove invalid characters
      raw = raw.replace(/[<>:"/\\|?*]+/g, "");
      if (raw) {
        // Ensure .pdf extension (case-insensitive)
        if (!/\.pdf$/i.test(raw)) {
          raw += ".pdf";
        }
        filename = raw;
      }
    }

    const createdPdfsSection = document.getElementById("createdPdfsSection");
    const createdPdfList = document.getElementById("createdPdfList");
    createdPdfsSection.classList.remove("hidden");

    const li = document.createElement("li");
    li.className = "file-item";

    const meta = document.createElement("div");
    meta.className = "file-meta";

    const nameEl = document.createElement("div");
    nameEl.className = "file-name";
    nameEl.textContent = filename;

    const sizeEl = document.createElement("div");
    sizeEl.className = "file-size";
    sizeEl.textContent = formatBytes(pdfBlob.size);

    meta.appendChild(nameEl);
    meta.appendChild(sizeEl);
    li.appendChild(meta);

    const downloadBtn = document.createElement("a");
    downloadBtn.className = "btn btn-primary";
    downloadBtn.href = downloadUrl;
    downloadBtn.download = filename;
    downloadBtn.textContent = "Download PDF";
    downloadBtn.addEventListener("click", () => {
      URL.revokeObjectURL(downloadUrl);
    });
    li.appendChild(downloadBtn);

    createdPdfList.appendChild(li);

    showStatus("PDF created! Click Download PDF below.", "success");
  } catch (err) {
    showStatus(err.message || "Something went wrong while creating the PDF.", "error");
  } finally {
    convertBtn.disabled = selectedFiles.length === 0;
    convertBtn.querySelector(".btn-label").textContent = "Convert to PDF";
  }
});
