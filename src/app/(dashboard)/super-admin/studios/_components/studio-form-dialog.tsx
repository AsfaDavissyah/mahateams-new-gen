"use client";

import { useState } from "react";
import { Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { LeafletMapPicker } from "./leaflet-map-picker";
import { slugifyStudioName, WEEKDAYS, type Studio, type StudioPayload } from "./studio-types";

export function StudioFormDialog({
  open,
  mode,
  initialStudio,
  isPending,
  error,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  mode: "add" | "edit";
  initialStudio: Studio | null;
  isPending: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: StudioPayload) => void;
}) {
  const [name, setName] = useState(initialStudio?.name ?? "");
  const [slug, setSlug] = useState(initialStudio?.slug ?? "");
  const [address, setAddress] = useState(initialStudio?.address ?? "");
  const [notificationEmail, setNotificationEmail] = useState(initialStudio?.notificationEmail ?? "");
  const [lat, setLat] = useState(initialStudio?.latitude != null ? String(initialStudio.latitude) : "");
  const [lng, setLng] = useState(initialStudio?.longitude != null ? String(initialStudio.longitude) : "");
  const [radius, setRadius] = useState(initialStudio ? String(initialStudio.radiusMeters) : "100");
  const [weekStart, setWeekStart] = useState(initialStudio ? String(initialStudio.weekStartDay) : "1");
  const [gpsLoading, setGpsLoading] = useState(false);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      alert("Your browser does not support GPS location detection.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
        alert("Failed to detect location. Make sure location permissions are granted and GPS is active.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name,
      slug,
      address: address || null,
      notificationEmail: notificationEmail || null,
      latitude: lat ? parseFloat(lat) : null,
      longitude: lng ? parseFloat(lng) : null,
      radiusMeters: parseInt(radius) || 100,
      weekStartDay: parseInt(weekStart) || 1,
    });
  };

  const prefix = mode === "edit" ? "edit" : "add";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit Branch Studio" : "Add Branch Studio"}</DialogTitle>
          <DialogDescription>
            {mode === "edit" ? "Update selected branch studio information." : "Register a new branch studio entity to the system."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-1.5">
            <Label htmlFor={`${prefix}-name`}>Studio Name *</Label>
            <Input
              id={`${prefix}-name`}
              placeholder="e.g. Studio Kipa"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSlug(slugifyStudioName(e.target.value));
              }}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${prefix}-slug`}>Studio Slug *</Label>
            <Input id={`${prefix}-slug`} placeholder="e.g. studio-kipa" value={slug} onChange={(e) => setSlug(e.target.value)} required />
            <p className="text-[10px] text-zinc-500">Use lowercase letters, numbers, and hyphens (-).</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${prefix}-address`}>Physical Address</Label>
            <Input id={`${prefix}-address`} placeholder="Full studio address" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${prefix}-notification-email`}>Notification Email (Optional)</Label>
            <Input id={`${prefix}-notification-email`} type="email" placeholder="e.g. hr.kipa@kolega.local" value={notificationEmail} onChange={(e) => setNotificationEmail(e.target.value)} />
            <p className="text-[10px] text-zinc-500">Target email for request notifications. If empty, falls back to studio admins.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor={`${prefix}-lat`}>Latitude</Label>
              <Input id={`${prefix}-lat`} type="number" step="any" placeholder="-6.200000" value={lat} onChange={(e) => setLat(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`${prefix}-lng`}>Longitude</Label>
              <Input id={`${prefix}-lng`} type="number" step="any" placeholder="106.816666" value={lng} onChange={(e) => setLng(e.target.value)} />
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleDetectLocation} disabled={gpsLoading} className="w-full flex items-center gap-1.5 justify-center text-xs h-9 shadow-none border border-zinc-200 dark:border-zinc-800">
            {gpsLoading ? <LoadingSpinner size={14} /> : <Navigation className="size-3.5 text-blue-600 dark:text-blue-400" />}
            Use Current Location
          </Button>
          <div className="grid gap-1.5">
            <Label>Location Map (Click / Drag Pin to Set Coordinates)</Label>
            <LeafletMapPicker
              lat={parseFloat(lat) || -6.2}
              lng={parseFloat(lng) || 106.816666}
              onChange={(nextLat, nextLng) => { setLat(nextLat.toFixed(6)); setLng(nextLng.toFixed(6)); }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor={`${prefix}-radius`}>Presence Radius (Meters)</Label>
              <Input id={`${prefix}-radius`} type="number" placeholder="100" value={radius} onChange={(e) => setRadius(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`${prefix}-week`}>Weekly Work Start Day</Label>
              <select id={`${prefix}-week`} className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2.5 text-sm outline-none" value={weekStart} onChange={(e) => setWeekStart(e.target.value)}>
                {WEEKDAYS.map((wd) => <option key={wd.value} value={wd.value}>{wd.label}</option>)}
              </select>
            </div>
          </div>
          {error && <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/30 p-2 rounded border border-red-200 dark:border-red-900">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>Cancel</Button>
            <SubmitButton pending={isPending} loadingText="Saving...">{mode === "edit" ? "Save Changes" : "Save Studio"}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
