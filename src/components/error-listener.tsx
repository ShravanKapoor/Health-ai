"use client";
import { useEffect } from "react";
import { sendClientError } from "@/lib/client-report";

/** Reports uncaught browser errors so problems show up in monitoring, not only in someone's console. */
export function ErrorListener() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => { if (e.error) sendClientError(e.error); };
    const onRejection = (e: PromiseRejectionEvent) => sendClientError(e.reason);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => { window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onRejection); };
  }, []);
  return null;
}
