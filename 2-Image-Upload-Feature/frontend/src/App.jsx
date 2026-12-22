
import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API_URL = "http://localhost:5000";

function App() {
  const [image, setImage] = useState(null);
  const [imageName, setImageName] = useState("");
  const [preview, setPreview] = useState("");
  const [images, setImages] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState("");

  // Fetch uploaded images
  const fetchImages = async () => {
    try {
      const response = await axios.get(`${API_URL}/images`);
      setImages(response.data);
    } catch (error) {
      setMessage("Unable to load uploaded images.");
    }
  };

  // Load images when page opens
  useEffect(() => {
    fetchImages();
  }, []);

  // Select an image
  const handleImageChange = (event) => {
    const selectedImage = event.target.files[0];

    if (!selectedImage) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/jpg",
      "image/gif",
      "image/webp"
    ];

    if (!allowedTypes.includes(selectedImage.type)) {
      setMessage("Please select a valid image!");
      setImage(null);
      setPreview("");
      event.target.value = "";
      return;
    }

    // Maximum size: 10 MB
    if (selectedImage.size > 10 * 1024 * 1024) {
      setMessage("Image is too large! Maximum size is 10 MB.");
      setImage(null);
      setPreview("");
      event.target.value = "";
      return;
    }

    setImage(selectedImage);
    setPreview(URL.createObjectURL(selectedImage));
    setMessage("");
  };

  // Upload image with custom name
  const handleUpload = async () => {
    if (!image) {
      setMessage("Please choose an image!");
      return;
    }

    if (!imageName.trim()) {
      setMessage("Please enter an image name!");
      return;
    }

    const formData = new FormData();

    // Add image name before image
    formData.append("imageName", imageName.trim());
    formData.append("image", image);

    try {
      setLoading(true);
      setMessage("");

      const response = await axios.post(
        `${API_URL}/upload`,
        formData
      );

      setImages((previousImages) => [
        response.data.image,
        ...previousImages
      ]);

      setMessage(
        `Image uploaded successfully as ${response.data.image.filename}!`
      );

      setImage(null);
      setImageName("");
      setPreview("");

      document.getElementById("imageInput").value = "";

    } catch (error) {
      setMessage(
        error.response?.data?.message || "Image upload failed!"
      );
    } finally {
      setLoading(false);
    }
  };

  // Delete uploaded image
  const handleDelete = async (filename) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this image?"
    );

    if (!confirmDelete) return;

    try {
      setDeleting(filename);
      setMessage("");

      await axios.delete(
        `${API_URL}/images/${encodeURIComponent(filename)}`
      );

      setImages((previousImages) =>
        previousImages.filter(
          (item) => item.filename !== filename
        )
      );

      setMessage("Image deleted successfully!");

    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to delete image."
      );
    } finally {
      setDeleting("");
    }
  };

  return (
    <div className="app">
      <div className="upload-card">

        <h1>Image Upload Studio</h1>

        <p className="subtitle">
          Upload, preview and manage your images with custom names.
        </p>

        {/* Choose Image */}
        <div className="upload-area">

          <h3>Choose an Image</h3>

          <input
            id="imageInput"
            type="file"
            accept="image/jpeg,image/png,image/jpg,image/gif,image/webp"
            onChange={handleImageChange}
          />

          <p className="file-info">
            Supported formats: JPG, JPEG, PNG, GIF, WEBP
            <br />
            Maximum image size: 10 MB
          </p>

          {image && (
            <p className="selected-file">
              Selected Image: {image.name}
            </p>
          )}

          {/* Custom Image Name */}
          <div className="name-input">
            <label htmlFor="imageName">
              Enter Image Name
            </label>

            <input
              id="imageName"
              type="text"
              placeholder="Example: My_Favourite_Image"
              value={imageName}
              onChange={(event) => setImageName(event.target.value)}
              maxLength={80}
            />
          </div>

          {/* Preview */}
          {preview && (
            <div className="preview">
              <h3>Image Preview</h3>

              <img
                src={preview}
                alt="Selected image preview"
              />
            </div>
          )}

        </div>

        {/* Upload Button */}
        <button
          className="upload-button"
          onClick={handleUpload}
          disabled={loading}
        >
          {loading ? "Uploading..." : "Upload Image"}
        </button>

        {/* Status Message */}
        {message && (
          <p className="message">
            {message}
          </p>
        )}

        {/* Image Gallery */}
        <div className="gallery">

          <h2>Uploaded Images</h2>

          <p className="image-count">
            Total Images: {images.length}
          </p>

          {images.length === 0 ? (
            <p className="empty-message">
              No images uploaded yet.
            </p>
          ) : (
            <div className="gallery-grid">

              {images.map((item) => (
                <div
                  className="gallery-item"
                  key={item.filename}
                >

                  <img
                    src={item.imageUrl}
                    alt={item.imageName || item.filename}
                  />

                  <h3 className="gallery-image-name">
                    {item.imageName || item.filename}
                  </h3>

                  <p className="gallery-filename">
                    {item.filename}
                  </p>

                  <button
                    className="delete-button"
                    onClick={() => handleDelete(item.filename)}
                    disabled={deleting === item.filename}
                  >
                    {deleting === item.filename
                      ? "Deleting..."
                      : "Delete Image"}
                  </button>

                </div>
              ))}

            </div>
          )}

        </div>

      </div>
    </div>
  );
}

export default App;
