"use client";

import { useEffect, useState, useCallback } from "react";
import type { Category } from "@/types";
import { slugify } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Pencil, Trash2, Plus, Loader2, GripVertical } from "lucide-react";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/categories");
    const json = await res.json();
    setCategories(json.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this category? Assets using it will keep their category slug but it won't appear in filters.")) return;
    setDeleteId(id);
    await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    setDeleteId(null);
    fetchCategories();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create and manage asset categories. These appear in the gallery
            filter bar, header nav, and footer.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Category
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-sm">No categories yet.</p>
          <p className="text-xs mt-1">
            Create categories to organize your assets — themes, effects,
            brushes, templates, anything.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Icon</TableHead>
                <TableHead>Color</TableHead>
                <TableHead>Visible</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((cat) => (
                <TableRow key={cat.id}>
                  <TableCell className="text-muted-foreground text-xs">
                    <GripVertical className="h-4 w-4 inline" />
                    {cat.sort_order}
                  </TableCell>
                  <TableCell className="font-medium">{cat.name}</TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {cat.slug}
                  </TableCell>
                  <TableCell className="text-xs">{cat.icon}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-xs">
                      {cat.color}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {cat.is_visible ? (
                      <Badge className="bg-green-500/20 text-green-300 text-xs">
                        Yes
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        Hidden
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditing(cat)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={deleteId === cat.id}
                        onClick={() => handleDelete(cat.id)}
                      >
                        {deleteId === cat.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create Dialog */}
      <CategoryFormDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        onSaved={fetchCategories}
      />

      {/* Edit Dialog */}
      <CategoryFormDialog
        open={!!editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        category={editing ?? undefined}
        onSaved={fetchCategories}
      />
    </div>
  );
}

// ─── Category Form Dialog ────────────────────────────────────────────────────

interface FormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category;
  onSaved: () => void;
}

function CategoryFormDialog({ open, onOpenChange, category, onSaved }: FormProps) {
  const isEdit = !!category;

  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "Package");
  const [color, setColor] = useState(category?.color ?? "violet");
  const [sortOrder, setSortOrder] = useState(category?.sort_order?.toString() ?? "0");
  const [isVisible, setIsVisible] = useState(category?.is_visible ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Reset form when category prop changes
  useEffect(() => {
    if (category) {
      setName(category.name);
      setSlug(category.slug);
      setDescription(category.description);
      setIcon(category.icon);
      setColor(category.color);
      setSortOrder(category.sort_order.toString());
      setIsVisible(category.is_visible);
    } else {
      setName("");
      setSlug("");
      setDescription("");
      setIcon("Package");
      setColor("violet");
      setSortOrder("0");
      setIsVisible(true);
    }
  }, [category, open]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEdit) setSlug(slugify(val));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    const payload = {
      name,
      slug,
      description,
      icon,
      color,
      sort_order: parseInt(sortOrder || "0", 10),
      is_visible: isVisible,
    };

    const url = isEdit
      ? `/api/admin/categories/${category.id}`
      : "/api/admin/categories";
    const method = isEdit ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(json.error ?? "Failed to save category");
      return;
    }

    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Category" : "Create Category"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {error && (
            <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded">
              {error}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="catName">Name *</Label>
              <Input
                id="catName"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Brushes"
                required
              />
            </div>
            <div>
              <Label htmlFor="catSlug">Slug *</Label>
              <Input
                id="catSlug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="brushes"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="catDesc">Description</Label>
            <Input
              id="catDesc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Premium brush packs for Photoshop & Procreate"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="catIcon">Icon name</Label>
              <Input
                id="catIcon"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="Package"
              />
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Lucide icon name
              </p>
            </div>
            <div>
              <Label htmlFor="catColor">Color</Label>
              <Input
                id="catColor"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="violet"
              />
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Tailwind color
              </p>
            </div>
            <div>
              <Label htmlFor="catSort">Sort Order</Label>
              <Input
                id="catSort"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="catVisible"
              checked={isVisible}
              onCheckedChange={setIsVisible}
            />
            <Label htmlFor="catVisible">Visible in gallery</Label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? "Update" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
