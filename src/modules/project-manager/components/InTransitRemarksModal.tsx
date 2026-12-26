"use client";

import React, { useEffect, useState } from "react";
import { X, MessageSquare } from "lucide-react";
import Button from "@/components/ui/Button";
import { updateOrderInTransitRemarks } from "../services/courierTracking.service";

interface InTransitRemarksModalProps {
  isOpen: boolean;
  orderId: number | null;
  orderNumber: string | null;
  initialRemarks?: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function InTransitRemarksModal({
  isOpen,
  orderId,
  orderNumber,
  initialRemarks,
  onClose,
  onSuccess,
}: InTransitRemarksModalProps) {
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = Boolean(initialRemarks && initialRemarks.trim());

  useEffect(() => {
    if (isOpen) {
      setRemarks(initialRemarks || "");
      setError(null);
    }
  }, [isOpen, orderId, initialRemarks]);

  if (!isOpen || !orderId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const trimmed = remarks.trim();
      await updateOrderInTransitRemarks(orderId, trimmed ? trimmed : null);
      onSuccess();
    } catch (err: any) {
      console.error("Failed to update in-transit remarks:", err);
      setError(err?.response?.data?.detail || "Failed to update in-transit remarks.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-[2500] p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-slate-50/50">
          <div className="flex items-center gap-2">
            <MessageSquare className="text-indigo-600" size={18} />
            <h3 className="font-extrabold text-slate-800 text-sm uppercase">
              {isEditing ? "Edit In-Transit Remarks" : "Add In-Transit Remarks"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 text-xs font-semibold text-slate-600">
          <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 text-slate-700">
            Order: <strong className="text-indigo-900 font-extrabold">#{orderNumber || orderId}</strong>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="in-transit-remarks-input" className="text-[11px] font-bold uppercase text-slate-600">
              In-Transit Remarks
            </label>
            <textarea
              id="in-transit-remarks-input"
              rows={4}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter transit / courier remarks..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-indigo-600 focus:bg-white transition-all resize-none"
            />
          </div>

          {error && (
            <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 border-none text-white font-bold"
            >
              {isSubmitting ? "Saving..." : isEditing ? "Update Remarks" : "Save Remarks"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
