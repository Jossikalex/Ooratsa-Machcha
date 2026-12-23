"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Category, Food } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export default function AdminFoodsPage() {
  const supabase = useMemo(() => createClient(), []);
  const [foods, setFoods] = useState<Food[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [foodResult, categoryResult] = await Promise.all([
      supabase.from("foods").select("*").order("name"),
      supabase.from("categories").select("*").order("sort_order"),
    ]);

    if (foodResult.error) setError(foodResult.error.message);
    else setFoods((foodResult.data ?? []) as Food[]);

    if (categoryResult.error) setError(categoryResult.error.message);
    else setCategories((categoryResult.data ?? []) as Category[]);

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setCategoryId("");
    setPrice("");
    setDescription("");
    setImageUrl("");
    setIsAvailable(true);
    setIsFeatured(false);
    setShowForm(false);
  }

  function startEdit(food: Food) {
    setEditingId(food.id);
    setName(food.name);
    setCategoryId(food.category_id ?? "");
    setPrice(String(food.price));
    setDescription(food.description ?? "");
    setImageUrl(food.image_url ?? "");
    setIsAvailable(food.is_available);
    setIsFeatured(food.is_featured);
    setShowForm(true);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleImageUpload(file: File | null) {
    if (!file) return;
    setError(null);

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Images must be 5 MB or smaller.");
      return;
    }

    setUploading(true);

    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `foods/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 10)}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("menu-images")
        .upload(path, file, { cacheControl: "3600", upsert: false });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("menu-images")
        .getPublicUrl(path);

      setImageUrl(data.publicUrl);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload this image."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("A food name is required.");
      return;
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError("Please enter a valid price.");
      return;
    }

    setSaving(true);
    const payload = {
      name: name.trim(),
      category_id: categoryId || null,
      price: numericPrice,
      description: description.trim() || null,
      image_url: imageUrl.trim() || null,
      is_available: isAvailable,
      is_featured: isFeatured,
    };

    try {
      const query = editingId
        ? supabase.from("foods").update(payload).eq("id", editingId)
        : supabase.from("foods").insert(payload);

      const { error: saveError } = await query;
      if (saveError) throw saveError;

      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this food.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(food: Food) {
    const { error: updateError } = await supabase
      .from("foods")
      .update({ is_available: !food.is_available })
      .eq("id", food.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setFoods((prev) =>
      prev.map((item) =>
        item.id === food.id
          ? { ...item, is_available: !item.is_available }
          : item
      )
    );
  }

  async function toggleFeatured(food: Food) {
    const { error: updateError } = await supabase
      .from("foods")
      .update({ is_featured: !food.is_featured })
      .eq("id", food.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setFoods((prev) =>
      prev.map((item) =>
        item.id === food.id
          ? { ...item, is_featured: !item.is_featured }
          : item
      )
    );
  }

  async function handleDelete(food: Food) {    if (!window.confirm(`Delete "${food.name}" from the menu?`)) return;

    const { error: deleteError } = await supabase
      .from("foods")
      .delete()
      .eq("id", food.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    await load();
  }

  const categoryName = (id: string | null) =>
    categories.find((category) => category.id === id)?.name ?? "Uncategorised";

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return foods;
    return foods.filter(
      (food) =>
        food.name.toLowerCase().includes(term) ||
        categoryName(food.category_id).toLowerCase().includes(term)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foods, search, categories]);

  return (
    <div>
      <header className="flex flex-col gap-3 border-b border-espresso/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Menu items</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight">Foods</h1>
          <p className="mt-2 text-sm text-espresso/55">
            Add dishes, set prices and hide anything that has sold out.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
          className="btn btn-primary btn-sm w-fit"
        >
          {showForm ? "Close form" : "Add food"}
        </button>
      </header>

      {error && (
        <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="card mt-6 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">
              {editingId ? "Edit food" : "New food"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-espresso/45 hover:text-espresso"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="label">
                Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Flat White"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="category" className="label">
                Category
              </label>
              <select
                id="category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="input"
              >
                <option value="">Uncategorised</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="price" className="label">
                Price (ETB)
              </label>
              <input
                id="price"
                type="number"
                step="0.01"
                min="0"
                required
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="4.25"
                className="input"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="imageFile" className="label">
                Food image
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  id="imageFile"
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    void handleImageUpload(event.target.files?.[0] ?? null);
                    event.target.value = "";
                  }}
                  className="block w-full max-w-sm text-xs text-espresso/60 file:mr-3 file:rounded-full file:border-0 file:bg-espresso file:px-4 file:py-2 file:text-xs file:font-semibold file:text-cream hover:file:bg-coffee"
                />
                {uploading && (
                  <span className="text-xs font-medium text-coffee">
                    Uploading…
                  </span>
                )}
                {imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt="Selected food"
                    className="h-12 w-12 rounded-xl border border-espresso/10 object-cover"
                  />
                )}
              </div>
              <input
                id="imageUrl"
                type="url"
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="Or paste an image URL"
                className="input mt-2"
              />
              <p className="mt-1 text-[11px] text-espresso/40">
                Uploads are stored in the public menu-images bucket.
              </p>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="description" className="label">
                Description
              </label>
              <textarea
                id="description"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What makes it special?"
                className="input resize-none"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(event) => setIsAvailable(event.target.checked)}
                className="h-4 w-4 rounded border-espresso/30 text-caramel focus:ring-caramel"
              />
              Available to order
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(event) => setIsFeatured(event.target.checked)}
                className="h-4 w-4 rounded border-espresso/30 text-caramel focus:ring-caramel"
              />
              Feature this dish as a chef&apos;s pick
            </label>
          </div>

          <div className="mt-5 flex gap-2">
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? "Saving…" : editingId ? "Save changes" : "Create food"}
            </button>
            <button type="button" onClick={resetForm} className="btn btn-outline">
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="card mt-6 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-espresso/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl">
            All foods{" "}
            <span className="text-sm font-sans text-espresso/40">
              ({filtered.length})
            </span>
          </h2>
          <div className="w-full sm:max-w-xs">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search foods…"
              className="input py-2 text-xs"
              aria-label="Search foods"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-espresso/5"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-espresso/50">
            No foods match. Try adding one.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-espresso/[0.03]">
                <tr>
                  <th className="table-head">Item</th>
                  <th className="table-head">Category</th>
                  <th className="table-head">Price</th>
                  <th className="table-head">Featured</th>
                  <th className="table-head">Status</th>
                  <th className="table-head text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10">
                {filtered.map((food) => (
                  <tr key={food.id} className="hover:bg-espresso/[0.02]">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-espresso/5">
                          {food.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={food.image_url}
                              alt={food.name}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold">{food.name}</p>
                          <p className="max-w-[16rem] truncate text-xs text-espresso/45">
                            {food.description || "No description"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell text-espresso/55">
                      {categoryName(food.category_id)}
                    </td>
                    <td className="table-cell font-semibold">
                      {formatCurrency(food.price)}
                    </td>
                    <td className="table-cell">
                      <button
                        type="button"
                        onClick={() => toggleFeatured(food)}
                        className={`badge ${
                          food.is_featured
                            ? "bg-amber-100 text-amber-800"
                            : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {food.is_featured ? "Featured" : "Standard"}
                      </button>
                    </td>
                    <td className="table-cell">
                      <button
                        type="button"
                        onClick={() => toggleAvailability(food)}
                        className={`badge ${
                          food.is_available
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {food.is_available ? "Available" : "Hidden"}
                      </button>
                    </td>
                    <td className="table-cell">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(food)}
                          className="btn btn-outline btn-sm"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(food)}
                          className="btn btn-danger btn-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
