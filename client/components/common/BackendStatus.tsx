"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

interface HealthResponse {
  success: boolean;
  message: string;
  service: string;
  timestamp: string;
}

export default function BackendStatus() {
  const [status, setStatus] = useState<
    "checking" | "connected" | "disconnected"
  >("checking");

  const [message, setMessage] = useState("Checking backend connection...");

  useEffect(() => {
    let isMounted = true;

    async function checkBackend() {
      try {
        const response = await apiRequest<HealthResponse>("/v1/health");

        if (!isMounted) return;

        if (response.success) {
          setStatus("connected");
          setMessage(response.message);
        } else {
          setStatus("disconnected");
          setMessage("Backend connection failed.");
        }
      } catch {
        if (!isMounted) return;

        setStatus("disconnected");
        setMessage("Unable to connect to the backend.");
      }
    }

    checkBackend();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2">
        <span
          className={`h-3 w-3 rounded-full ${
            status === "connected"
              ? "bg-green-500"
              : status === "disconnected"
                ? "bg-red-500"
                : "animate-pulse bg-yellow-500"
          }`}
        />

        <span className="font-semibold capitalize">
          {status === "connected"
            ? "Connected"
            : status === "disconnected"
              ? "Disconnected"
              : "Checking"}
        </span>
      </div>

      <p className="text-center text-sm text-slate-500">{message}</p>
    </div>
  );
}