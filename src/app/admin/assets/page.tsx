"use client";

import { useEffect, useState, useCallback } from "react";
import type { Asset } from "@/types";
import { formatPrice, formatFileSize } from "@/lib/utils";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Pencil, Trash2, Plus, Loader2, ExternalLink } from "lucide-react";
import Link from "next/link";
import { AssetFormDialog } from "@/components/admin/AssetFormDialog";

export default function AdminAssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editAsset, setEditAsset] = useState<Asset | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/assets");
    const json = await res.json();
    setAssets(json.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const handleDelete = async (id: string) => {
    setDeleteId(id);
    await fetch(`/api/admin/assets/${id}`, { method: "DELETE" });
    setDeleteId(null);
    fetchAssets();
  };

  const categoryColor = () => {
    return "bg-primary/20 text-primary";
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assets</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your digital assets catalog.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/upload">
            <Button size="sm" variant="outline">
              <Plus className="mr-2 h-4 w-4" />
              Upload Files
            </Button>
          </Link>
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New Asset
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : assets.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-sm">No assets yet.</p>
          <p className="text-xs mt-1">
            Click &quot;New Asset&quot; to create your first listing.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[280px]">Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Format</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Size</TableHead>
                <TableHead>Featured</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assets.map((asset) => (
                <TableRow key={asset.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-sm">{asset.name}</span>
                      <span className="text-xs text-muted-foreground truncate max-w-[240px]">
                        {asset.slug}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={categoryColor()}
                    >
                      {asset.category}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs uppercase font-mono">
                      {asset.format}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatPrice(asset.price_cents)}
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {formatFileSize(asset.file_size_bytes)}
                  </TableCell>
                  <TableCell>
                    {asset.is_featured && (
                      <Badge className="bg-amber-500/20 text-amber-300 text-xs">
                        Featured
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/asset/${asset.id}`} target="_blank">
                        <Button variant="ghost" size="sm">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditAsset(asset)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={deleteId === asset.id}
                        onClick={() => handleDelete(asset.id)}
                      >
                        {deleteId === asset.id ? (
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
      <AssetFormDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        onSaved={fetchAssets}
      />

      {/* Edit Dialog — key forces remount so useState picks up new asset values */}
      {editAsset && (
        <AssetFormDialog
          key={editAsset.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditAsset(null);
          }}
          asset={editAsset}
          onSaved={fetchAssets}
        />
      )}
    </div>
  );
}
