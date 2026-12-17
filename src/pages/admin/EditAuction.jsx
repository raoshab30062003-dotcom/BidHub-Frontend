import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, Trash2, Star, Gavel } from "lucide-react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { getImageUrl } from "../../utils/imageUrl";

const MAX_IMAGES = 8;
const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const pad = (n) => String(n).padStart(2, "0");

// Format a date for <input type="datetime-local"> in the admin's local time
const toLocalInput = (value) => {
  const date = new Date(value);

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
};

const inputClass =
  "w-full bg-[#0b0b16] border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-purple-500 disabled:opacity-60";

function EditAuction() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [auction, setAuction] = useState(null);
  const [form, setForm] = useState(null);
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [saving, setSaving] = useState(""); // "", "save" or "schedule"
  const [uploading, setUploading] = useState(false);
  const [imageBusyId, setImageBusyId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadImages = useCallback(async () => {
    const response = await api.get(`/auction-images/${id}`);
    setImages(response.data.data || []);
  }, [id]);

  // Load the draft, the categories and the images
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setLoadError("");

        const [detailsResponse, categoriesResponse, imagesResponse] =
          await Promise.all([
            api.get(`/auctions/admin/${id}/details`, {
              params: { page: 1, limit: 1 },
            }),
            api.get("/categories"),
            api.get(`/auction-images/${id}`),
          ]);

        if (cancelled) return;

        const data = detailsResponse.data.auction;
        const categoryList = categoriesResponse.data.data || [];

        // An inactive category is not in the list: ask the admin to choose again
        const categoryStillActive = categoryList.some(
          (category) => Number(category.id) === Number(data.category_id)
        );

        setAuction(data);
        setCategories(categoryList);
        setImages(imagesResponse.data.data || []);

        setForm({
          title: data.title || "",
          category_id: categoryStillActive ? String(data.category_id) : "",
          description: data.description || "",
          starting_price: String(Number(data.starting_price)),
          minimum_increment: String(Number(data.minimum_increment)),
          start_time: toLocalInput(data.start_time),
          end_time: toLocalInput(data.end_time),
        });
      } catch (err) {
        console.error("Edit auction load error:", err);

        if (!cancelled) {
          setLoadError(
            err.response?.data?.message || "Unable to load this auction."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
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

  // schedule = true: save and publish in one step
  const handleSave = async (schedule) => {
    setError("");
    setNotice("");

    const problem = validate();

    if (problem) {
      setError(problem);
      return;
    }

    setSaving(schedule ? "schedule" : "save");

    let saved = false;

    try {
      await api.put(`/auctions/${id}`, {
        category_id: Number(form.category_id),
        title: form.title.trim(),
        description: form.description.trim(),
        starting_price: Number(form.starting_price),
        minimum_increment: Number(form.minimum_increment),
        start_time: new Date(form.start_time).toISOString(),
        end_time: new Date(form.end_time).toISOString(),
      });

      saved = true;

      if (schedule) {
        await api.patch(`/auctions/${id}/schedule`);

        navigate("/admin/auctions", {
          state: {
            message: `"${form.title.trim()}" was saved and scheduled.`,
          },
        });
        return;
      }

      setNotice("Changes saved.");
    } catch (err) {
      const message = err.response?.data?.message || "Something went wrong.";

      setError(
        saved
          ? `Your changes were saved, but scheduling failed: ${message}`
          : message
      );
    } finally {
      setSaving("");
    }
  };

  // Images are saved right away, separately from the form
  const handleFiles = async (e) => {
    const selected = Array.from(e.target.files);
    e.target.value = "";

    setError("");
    setNotice("");

    if (selected.length === 0) return;

    const room = MAX_IMAGES - images.length;

    if (room <= 0) {
      setError(`This auction already has the maximum of ${MAX_IMAGES} images.`);
      return;
    }

    if (selected.length > room) {
      setError(
        `You can add ${room} more ${room === 1 ? "image" : "images"} (maximum ${MAX_IMAGES}).`
      );
      return;
    }

    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError("Only JPG, PNG or WEBP images are allowed.");
        return;
      }

      if (file.size > MAX_SIZE) {
        setError(`${file.name} is larger than 5 MB.`);
        return;
      }
    }

    try {
      setUploading(true);

      const data = new FormData();
      selected.forEach((file) => data.append("images", file));

      await api.post(`/auction-images/${id}/upload`, data);
      await loadImages();

      setNotice(
        `${selected.length} ${selected.length === 1 ? "image" : "images"} uploaded.`
      );
    } catch (err) {
      setError(err.response?.data?.message || "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const makePrimary = async (image) => {
    try {
      setImageBusyId(image.id);
      setError("");
      setNotice("");

      await api.patch(`/auction-images/${id}/${image.id}/primary`);
      await loadImages();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change the main image.");
    } finally {
      setImageBusyId(null);
    }
  };

  const removeImage = async (image) => {
    if (!window.confirm("Delete this image?")) return;

    try {
      setImageBusyId(image.id);
      setError("");
      setNotice("");

      await api.delete(`/auction-images/${id}/${image.id}`);
      await loadImages();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the image.");
    } finally {
      setImageBusyId(null);
    }
  };

  const backLink = (
    <Link
      to="/admin/auctions"
      className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6"
    >
      <ArrowLeft size={18} />
      Back to Manage Auctions
    </Link>
  );

  if (loading) {
    return (
      <div className="text-white text-center p-10">
        Loading auction...
      </div>
    );
  }

  if (loadError || !auction || !form) {
    return (
      <div className="text-white">
        {backLink}
        <p className="text-red-400">{loadError || "Auction not found."}</p>
      </div>
    );
  }

  if (auction.status !== "draft") {
    return (
      <div className="text-white">
        {backLink}

        <h1 className="text-2xl font-bold">This auction cannot be edited</h1>

        <p className="text-gray-400 mt-2">
          Its status is <span className="capitalize">{auction.status}</span>.
          Only draft auctions can be edited.
        </p>
      </div>
    );
  }

  if (user && Number(auction.created_by) !== Number(user.id)) {
    return (
      <div className="text-white">
        {backLink}

        <h1 className="text-2xl font-bold">This draft belongs to another admin</h1>

        <p className="text-gray-400 mt-2">
          Only the admin who created a draft can edit it.
        </p>
      </div>
    );
  }

  const busy = Boolean(saving) || uploading;

  return (
    <div className="text-white max-w-3xl">

      {backLink}

      <h1 className="text-3xl font-bold">Edit Draft</h1>

      <p className="text-gray-400 mt-2">
        Change the details, then save, or save and schedule it.
        Times use your local timezone.
      </p>

      <div className="mt-8 bg-[#17172a] border border-white/10 rounded-2xl p-6 space-y-6">

        {/* Product details */}
        <div className="space-y-5">

          <div>
            <label className="block text-sm text-gray-300 mb-2">Title</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              maxLength={200}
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

        </div>

        {/* Images */}
        <div className="space-y-3">

          <label className="block text-sm text-gray-300">
            Product Images ({images.length}/{MAX_IMAGES})
          </label>

          <p className="text-xs text-gray-500">
            Image changes are saved immediately. The image marked "Main" is
            the one shown on cards.
          </p>

          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((image) => {
                const isPrimary =
                  image.is_primary === 1 ||
                  image.is_primary === true ||
                  image.is_primary === "1";

                return (
                  <div
                    key={image.id}
                    className="relative h-32 rounded-xl overflow-hidden bg-[#0b0b16]"
                  >
                    <img
                      src={getImageUrl(image.image_url)}
                      alt="Auction"
                      className="w-full h-full object-cover"
                    />

                    {isPrimary && (
                      <span className="absolute bottom-1 left-1 bg-purple-600 text-xs px-2 py-1 rounded-full">
                        Main
                      </span>
                    )}

                    <div className="absolute top-1 right-1 flex gap-1">
                      {!isPrimary && (
                        <button
                          type="button"
                          disabled={imageBusyId === image.id}
                          onClick={() => makePrimary(image)}
                          aria-label="Make main image"
                          title="Make main image"
                          className="bg-black/70 hover:bg-purple-600 rounded-full p-1 disabled:opacity-50"
                        >
                          <Star size={14} />
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={imageBusyId === image.id}
                        onClick={() => removeImage(image)}
                        aria-label="Delete image"
                        title="Delete image"
                        className="bg-black/70 hover:bg-red-600 rounded-full p-1 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {images.length < MAX_IMAGES && (
            <label
              className={`flex items-center justify-center gap-2 border border-dashed border-gray-600 rounded-xl p-5 text-gray-400 transition ${
                uploading
                  ? "opacity-60 cursor-wait"
                  : "cursor-pointer hover:border-purple-500 hover:text-white"
              }`}
            >
              <ImagePlus size={22} />
              {uploading ? "Uploading..." : "Add images"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading}
                onChange={handleFiles}
                className="hidden"
              />
            </label>
          )}

        </div>

        {notice && (
          <p className="text-green-400 text-sm bg-green-500/10 border border-green-500/20 rounded-lg p-3">
            {notice}
          </p>
        )}

        {error && (
          <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            {error}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={busy}
            className="flex-1 flex items-center justify-center gap-2 bg-[#2a2a45] hover:bg-[#33335a] disabled:opacity-50 py-3 rounded-xl font-semibold transition"
          >
            {saving === "save" ? "Saving..." : "Save changes"}
          </button>

          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={busy}
            className="flex-1 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 py-3 rounded-xl font-semibold transition"
          >
            <Gavel size={18} />
            {saving === "schedule" ? "Scheduling..." : "Save & schedule"}
          </button>
        </div>

      </div>
    </div>
  );
}

export default EditAuction;