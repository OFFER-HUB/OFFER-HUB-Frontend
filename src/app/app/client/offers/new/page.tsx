"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useModeStore } from "@/stores/mode-store";
import { OfferForm } from "@/components/offers/OfferForm";

export default function CreateOfferPage(): React.JSX.Element {
  const router = useRouter();
  const { setMode } = useModeStore();

  useEffect(() => {
    setMode("client");
  }, [setMode]);

  return (
    <OfferForm
      mode="create"
      cancelHref="/app/client/dashboard"
      onSuccess={() => void router.push("/app/client/offers?created=true")}
    />
  );
}
