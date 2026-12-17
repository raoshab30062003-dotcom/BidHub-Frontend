import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ImagePlus, X, Gavel } from "lucide-react";
import api from "../../api/axios";

const MAX_IMAGES = 8;
const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const pad = (n) => String(n).padStart(2, "0");

// Format a Date for <input type="datetime-local">
const toLocalInput = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
  `T${pad(date.getHours())}:${pad(date.getMinutes())}`;

const inputClass =
  "w-full bg-[#0b0b16] border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-purple-500 disabled:opacity-60";

function AddAuction() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);

  const [form, setForm] = useState(() => {
    const now = Date.now();

    return {
      title: "",
      category_id: "",
      description: "",
      starting_price: "",
      minimum_increment: "500",
      start_time: toLocalInput(new Date(now + 10 * 60 * 1000)),
      end_time: toLocalInput(new Date(now + 24 * 60 * 60 * 1000)),
    };
  });

  const [images, setImages] = useState([]);
  const [publishNow, setPublishNow] = useState(true);

  const [createdId, setCreatedId] = useState(null);
  const [imagesUploaded, setImagesUploaded] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState("");
  const [error, setError] = useState("");

  // Free the preview URLs when leaving the page
  const imagesRef = useRef([]);
  imagesRef.current = images;

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, []);

  // Load categories for the dropdown
  useEffect(() => {
    api
      .get("/categories")
      .then((res) => setCategories(res.data.data || []))
      .catch((err) => {
        console.error("Categories error:", err);
        setError("Unable to load categories.");
      });
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFiles = (e) => {
    const selected = Array.from(e.target.files);
    e.target.value = "";
    setError("");

    const valid = [];

    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError("Only JPG, PNG or WEBP images are allowed.");
        continue;
      }

      if (file.size > MAX_SIZE) {
        setError(`${file.name} is larger than 5 MB.`);
        continue;
      }

      valid.push({ file, preview: URL.createObjectURL(file) });
    }

    const room = MAX_IMAGES - images.length;
    const accepted = valid.slice(0, room);

    valid.slice(room).forEach((item) => URL.revokeObjectURL(item.preview));

    if (valid.length > room) {
      setError(`You can add up to ${MAX_IMAGES} images.`);
    }

    setImages([...images, ...accepted]);
  };

  const removeImage = (index) => {
    URL.revokeObjectURL(images[index].preview);
    setImages(images.filter((_, i) => i !== index));
  };

  const validate = () => {
    if (!form.title.trim()) return "Title is required.";
    if (!form.category_id) return "Please choose a category.";

    if (!(Number(form.starting_price) > 0)) {
      return "Starting price must be greater than zero.";
    }

    if (!(Number(form.minimum_increment) > 0)) {
      return "Minimum increment must be greater than zero.";
    }

    const start = new Date(form.start_time);
    const end = new Date(form.end_time);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return "Please choose valid start and end times.";
    }

    if (end <= start) return "End time must be after the start time.";
    if (end <= new Date()) return "End time must be in the future.";

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const problem = validate();

    if (problem) {
      setError(problem);
      return;
    }

    setSubmitting(true);

    let auctionId = createdId;

    try {
      // Step 1: create the draft auction
      if (!auctionId) {
        setStep("Creating auction...");

        const response = await api.post("/auctions", {
          category_id: Number(form.category_id),
          title: form.title.trim(),
          description: form.description.trim(),
          starting_price: Number(form.starting_price),
          minimum_increment: Number(form.minimum_increment),
          start_time: new Date(form.start_time).toISOString(),
          end_time: new Date(form.end_time).toISOString(),
        });

        auctionId = response.data.data.id;
        setCreatedId(auctionId);
      }

      // Step 2: upload images
      if (images.length > 0 && !imagesUploaded) {
        setStep("Uploading images...");

        const data = new FormData();
        images.forEach(({ file }) => data.append("images", file));

        await api.post(`/auction-images/${auctionId}/upload`, data);
        setImagesUploaded(true);
      }

      // Step 3: schedule (publish)
      if (publishNow) {
        setStep("Scheduling auction...");
        await api.patch(`/auctions/${auctionId}/schedule`);
      }

      navigate("/admin/auctions", {
        state: {
          message: publishNow
            ? `"${form.title.trim()}" was created and scheduled.`
            : `"${form.title.trim()}" was saved as a draft.`,
        },
      });
    } catch (err) {
      const message = err.response?.data?.message || "Something went wrong.";

      setError(
        auctionId
          ? `Auction #${auctionId} was saved as a draft, but a later step failed: ${message} Fix the problem and press the button again to continue.`
          : message
      );
    } finally {
      setSubmitting(false);
      setStep("");
    }
  };

  return (
    <div className="text-white max-w-3xl">

      <Link
        to="/admin/auctions"
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6"
      >
        <ArrowLeft size={18} />
        Back to Manage Auctions
      </Link>

      <h1 className="text-3xl font-bold">Add Auction</h1>

      <p className="text-gray-400 mt-2">
        List a new product for auction. Times use your local timezone.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 bg-[#17172a] border border-white/10 rounded-2xl p-6 space-y-6"
      >

        {/* Product details (locked after the draft is created) */}
        <fieldset disabled={Boolean(createdId)} className="space-y-5">

          <div>
            <label className="block text-sm text-gray-300 mb-2">Title</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              maxLength={200}
              placeholder="e.g. Vintage Leather Watch"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">Category</label>
            <select
              name="category_id"
              value={form.category_id}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              placeholder="Describe the product, condition, accessories..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Starting Price (₹)
              </label>
              <input
                type="number"
                name="starting_price"
                min="1"
                value={form.starting_price}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Minimum Bid Increment (₹)
              </label>
              <input
                type="number"
                name="minimum_increment"
                min="1"
                value={form.minimum_increment}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Start Time
              </label>
              <input
                type="datetime-local"
                name="start_time"
                value={form.start_time}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                End Time
              </label>
              <input
                type="datetime-local"
                name="end_time"
                value={form.end_time}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
          </div>

        </fieldset>

        {/* Images */}
        <fieldset disabled={imagesUploaded} className="space-y-3">

          <label className="block text-sm text-gray-300">
            Product Images (up to {MAX_IMAGES}, JPG/PNG/WEBP, 5 MB each)
          </label>

          <p className="text-xs text-gray-500">
            The first image becomes the main photo.
          </p>

          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((item, index) => (
                <div
                  key={item.preview}
                  className="relative h-28 rounded-xl overflow-hidden bg-[#0b0b16]"
                >
                  <img
                    src={item.preview}
                    alt={`Selected ${index + 1}`}
                    className="w-full h-full object-cover"
                  />

                  {index === 0 && (
                    <span className="absolute bottom-1 left-1 bg-purple-600 text-xs px-2 py-1 rounded-full">
                      Main
                    </span>
                  )}

                  {!imagesUploaded && (
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label="Remove image"
                      className="absolute top-1 right-1 bg-black/70 hover:bg-red-600 rounded-full p-1"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {imagesUploaded ? (
            <p className="text-sm text-green-400">Images uploaded.</p>
          ) : (
            images.length < MAX_IMAGES && (
              <label className="flex items-center justify-center gap-2 border border-dashed border-gray-600 hover:border-purple-500 rounded-xl p-5 cursor-pointer text-gray-400 hover:text-white transition">
                <ImagePlus size={22} />
                Choose images
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleFiles}
                  className="hidden"
                />
              </label>
            )
          )}

        </fieldset>

        {/* Publish option */}
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={publishNow}
            onChange={(e) => setPublishNow(e.target.checked)}
            className="mt-1 accent-purple-600"
          />

          <span className="text-sm text-gray-300">
            Schedule immediately after creating. The auction goes live
            automatically at the start time. If unchecked, it stays a draft.
          </span>
        </label>

        {error && (
          <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 py-3 rounded-xl font-semibold transition"
        >
          <Gavel size={18} />
          {submitting
            ? step || "Working..."
            : createdId
            ? "Continue"
            : "Create Auction"}
        </button>

      </form>
    </div>
  );
}

export default AddAuction;