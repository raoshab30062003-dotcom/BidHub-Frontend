import { useCallback, useEffect, useState } from "react";
import { MapPin, Plus, Pencil, Trash2, Star, X } from "lucide-react";
import api from "../api/axios";

const EMPTY_FORM = {
  full_name: "",
  phone: "",
  address_line: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
  is_default: false,
};

const inputClass =
  "w-full bg-[#0b0b16] border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-purple-500";

function Addresses() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [editing, setEditing] = useState(null); // null = closed, "new" or an address id
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadAddresses = useCallback(async () => {
    try {
      const response = await api.get("/addresses");

      setAddresses(response.data.addresses || []);
      setError("");
    } catch (err) {
      console.error("Addresses error:", err);

      setError(
        err.response?.data?.message || "Unable to load your addresses."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const openNew = () => {
    setForm({ ...EMPTY_FORM, is_default: addresses.length === 0 });
    setFormError("");
    setNotice("");
    setEditing("new");
  };

  const openEdit = (address) => {
    setForm({
      full_name: address.full_name || "",
      phone: address.phone || "",
      address_line: address.address_line || "",
      city: address.city || "",
      state: address.state || "",
      postal_code: address.postal_code || "",
      country: address.country || "India",
      is_default: Boolean(address.is_default),
    });
    setFormError("");
    setNotice("");
    setEditing(address.id);
  };

  const closeForm = () => {
    if (!saving) setEditing(null);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const validate = () => {
    const required = [
      ["full_name", "Full name"],
      ["phone", "Phone number"],
      ["address_line", "Address"],
      ["city", "City"],
      ["state", "State"],
      ["postal_code", "Postal code"],
      ["country", "Country"],
    ];

    for (const [field, label] of required) {
      if (!String(form[field]).trim()) return `${label} is required.`;
    }

    const phoneLength = form.phone.trim().length;

    if (phoneLength < 7 || phoneLength > 20) {
      return "Phone number must contain 7 to 20 characters.";
    }

    if (form.postal_code.trim().length > 10) {
      return "Postal code can have at most 10 characters.";
    }

    return "";
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    const problem = validate();

    if (problem) {
      setFormError(problem);
      return;
    }

    const payload = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      address_line: form.address_line.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      postal_code: form.postal_code.trim(),
      country: form.country.trim(),
      is_default: Boolean(form.is_default),
    };

    try {
      setSaving(true);

      if (editing === "new") {
        await api.post("/addresses", payload);
        setNotice("Address added.");
      } else {
        await api.put(`/addresses/${editing}`, payload);
        setNotice("Address updated.");
      }

      setEditing(null);
      await loadAddresses();
    } catch (err) {
      setFormError(err.response?.data?.message || "Unable to save the address.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (address) => {
    if (!window.confirm(`Delete the address for ${address.full_name}?`)) return;

    try {
      setBusyId(address.id);
      setNotice("");
      setError("");

      await api.delete(`/addresses/${address.id}`);

      setNotice("Address deleted.");
      await loadAddresses();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the address.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMakeDefault = async (address) => {
    try {
      setBusyId(address.id);
      setNotice("");
      setError("");

      await api.patch(`/addresses/${address.id}/default`);

      setNotice("Default address updated.");
      await loadAddresses();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to change the default address."
      );
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="text-white text-center p-10">
        Loading your addresses...
      </div>
    );
  }

  return (
    <div className="text-white max-w-4xl">

      {/* Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">My Addresses</h1>

          <p className="text-gray-400 mt-2">
            Delivery addresses for the auctions you win.
          </p>
        </div>

        <button
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 px-5 py-3 rounded-xl font-semibold transition"
        >
          <Plus size={18} />
          Add Address
        </button>
      </div>

      {notice && (
        <p className="mt-6 text-sm text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg p-3">
          {notice}
        </p>
      )}

      {error && (
        <p className="mt-6 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
          {error}
        </p>
      )}

      {/* Add / edit form */}
      {editing !== null && (
        <form
          onSubmit={handleSave}
          className="mt-6 bg-[#17172a] border border-white/10 rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">
              {editing === "new" ? "New address" : "Edit address"}
            </h2>

            <button
              type="button"
              onClick={closeForm}
              aria-label="Close"
              className="text-gray-400 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm text-gray-300 mb-2">Full name</label>
              <input
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                maxLength={100}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">Phone number</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                maxLength={15}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm text-gray-300 mb-2">
                Address (house, street, area)
              </label>
              <input
                name="address_line"
                value={form.address_line}
                onChange={handleChange}
                maxLength={255}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">City</label>
              <input
                name="city"
                value={form.city}
                onChange={handleChange}
                maxLength={100}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">State</label>
              <input
                name="state"
                value={form.state}
                onChange={handleChange}
                maxLength={100}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">Postal code</label>
              <input
                name="postal_code"
                value={form.postal_code}
                onChange={handleChange}
                maxLength={10}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">Country</label>
              <input
                name="country"
                value={form.country}
                onChange={handleChange}
                maxLength={100}
                className={inputClass}
              />
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer text-sm text-gray-300">
            <input
              type="checkbox"
              name="is_default"
              checked={form.is_default}
              onChange={handleChange}
              className="accent-purple-600"
            />
            Use as my default address
          </label>

          {formError && (
            <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              {formError}
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 px-6 py-3 rounded-xl font-semibold transition"
            >
              {saving ? "Saving..." : "Save address"}
            </button>

            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              className="bg-[#2a2a45] hover:bg-[#33335a] disabled:opacity-50 px-6 py-3 rounded-xl transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Address list */}
      {addresses.length === 0 && editing === null ? (
        <div className="mt-8 bg-[#151526] border border-white/10 rounded-2xl p-12 text-center">
          <MapPin size={40} className="mx-auto text-gray-500" />

          <h2 className="text-xl font-bold mt-4">No addresses yet</h2>

          <p className="text-gray-400 mt-2">
            Add an address so you can receive the items you win.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {addresses.map((address) => {
            const isDefault = Boolean(address.is_default);

            return (
              <div
                key={address.id}
                className={`bg-[#17172a] rounded-2xl p-5 border ${
                  isDefault ? "border-purple-500/60" : "border-gray-800"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-bold">{address.full_name}</h3>

                  {isDefault && (
                    <span className="shrink-0 text-xs px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 font-semibold">
                      Default
                    </span>
                  )}
                </div>

                <p className="text-gray-300 text-sm mt-2">
                  {address.address_line}
                </p>

                <p className="text-gray-300 text-sm">
                  {address.city}, {address.state} {address.postal_code}
                </p>

                <p className="text-gray-400 text-sm">{address.country}</p>

                <p className="text-gray-400 text-sm mt-2">
                  Phone: {address.phone}
                </p>

                <div className="mt-4 flex flex-wrap gap-4 text-sm">
                  <button
                    onClick={() => openEdit(address)}
                    className="inline-flex items-center gap-1 text-gray-300 hover:text-white"
                  >
                    <Pencil size={14} />
                    Edit
                  </button>

                  {!isDefault && (
                    <button
                      disabled={busyId === address.id}
                      onClick={() => handleMakeDefault(address)}
                      className="inline-flex items-center gap-1 text-gray-300 hover:text-purple-300 disabled:opacity-50"
                    >
                      <Star size={14} />
                      Make default
                    </button>
                  )}

                  <button
                    disabled={busyId === address.id}
                    onClick={() => handleDelete(address)}
                    className="inline-flex items-center gap-1 text-gray-300 hover:text-red-400 disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

export default Addresses;