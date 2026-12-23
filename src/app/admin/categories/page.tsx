"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Category } from "@/lib/types";

export default function AdminCategoriesPage() {
  const supabase = useMemo(() => createClient(), []);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isFeatured, setIsFeatured] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order");

    if (queryError) setError(queryError.message);
    else setCategories((data ?? []) as Category[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setImageUrl("");
    setSortOrder("0");
    setIsFeatured(false);
    setShowForm(false);
  }

  function startEdit(category: Category) {
    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description ?? "");
    setImageUrl(category.image_url ?? "");
    setSortOrder(String(category.sort_order));
    setIsFeatured(category.is_featured);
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
      const path = `categories/${Date.now()}-${Math.random()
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
      setError("A category name is required.");
      return;
    }

    setSaving(true);
    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      image_url: imageUrl.trim() || null,
      sort_order: Number(sortOrder) || 0,
      is_featured: isFeatured,
    };

    try {
      const query = editingId
        ? supabase.from("categories").update(payload).eq("id", editingId)
        : supabase.from("categories").insert(payload);

      const { error: saveError } = await query;
      if (saveError) throw saveError;

      resetForm();
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save this category."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleFeatured(category: Category) {
    const { error: updateError } = await supabase
      .from("categories")
      .update({ is_featured: !category.is_featured })
      .eq("id", category.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setCategories((prev) =>
      prev.map((item) =>
        item.id === category.id
          ? { ...item, is_featured: !item.is_featured }
          : item
      )
    );
  }

  async function handleDelete(category: Category) {    if (
      !window.confirm(
        `Delete "${category.name}"? Foods in this category will become uncategorised.`
      )
    ) {
      return;
    }

    const { error: deleteError } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    await load();
  }

  return (
    <div>
      <header className="flex flex-col gap-3 border-b border-espresso/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Menu structure</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight">Categories</h1>
          <p className="mt-2 text-sm text-espresso/55">
            Group the menu into coffee, breakfast, pastries and more.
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
          {showForm ? "Close form" : "Add category"}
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
              {editingId ? "Edit category" : "New category"}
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
                placeholder="Coffee"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="sortOrder" className="label">
                Sort order
              </label>
              <input
                id="sortOrder"
                type="number"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className="input"
              />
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
                placeholder="A short line shown to customers."
                className="input resize-none"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(event) => setIsFeatured(event.target.checked)}
                className="h-4 w-4 rounded border-espresso/30 text-caramel focus:ring-caramel"
              />
              Feature this category on the menu
            </label>
            <div className="sm:col-span-2">
              <label htmlFor="imageFile" className="label">
                Category image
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
                    alt="Selected category"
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
          </div>

          <div className="mt-5 flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary"
            >
              {saving ? "Saving…" : editingId ? "Save changes" : "Create category"}
            </button>
            <button type="button" onClick={resetForm} className="btn btn-outline">
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-espresso/10 px-5 py-4">
          <h2 className="font-display text-xl">All categories</h2>
          <span className="text-xs text-espresso/40">
            {categories.length} total
          </span>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-espresso/5"
              />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-espresso/50">
            No categories yet. Create your first one.
          </p>
        ) : (
          <div className="divide-y divide-espresso/10">
            {categories.map((category) => (
              <div
                key={category.id}
                className="flex flex-wrap items-center gap-4 px-5 py-4"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-espresso/5">
                  {category.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={category.image_url}
                      alt={category.name}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{category.name}</p>
                  <p className="truncate text-xs text-espresso/45">
                    {category.description || "No description"}
                  </p>
                </div>

                <span className="badge bg-espresso/5 text-espresso/50">
                  Sort {category.sort_order}
                </span>

                <button
                  type="button"
                  onClick={() => toggleFeatured(category)}
                  className={`badge ${
                    category.is_featured
                      ? "bg-amber-100 text-amber-800"
                      : "bg-stone-200 text-stone-600"
                  }`}
                >
                  {category.is_featured ? "Featured" : "Not featured"}
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(category)}
                    className="btn btn-outline btn-sm"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(category)}
                    className="btn btn-danger btn-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
