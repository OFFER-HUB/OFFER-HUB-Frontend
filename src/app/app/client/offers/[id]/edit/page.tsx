"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useModeStore } from "@/stores/mode-store";
import { Toast } from "@/components/ui/Toast";
import { OfferForm } from "@/components/offers/OfferForm";

export default function EditOfferPage(): React.JSX.Element {
  const router = useRouter();
  const params = useParams();
  const offerId = params.id as string;
  const { setMode } = useModeStore();
  const [showToast, setShowToast] = useState(false);

  const cancelHref = `/app/client/offers/${offerId}`;

  useEffect(() => {
    setMode("client");
  }, [setMode]);

  return (
    <>
      <OfferForm
        mode="edit"
        offerId={offerId}
        cancelHref={cancelHref}
        onSuccess={(id) => {
          setShowToast(true);
          setTimeout(() => void router.push(`/app/client/offers/${id}`), 1000);
        }}
      />

      {showToast && (
        <Toast
          message="Offer updated successfully!"
          type="success"
          onClose={() => setShowToast(false)}
        />
      )}
    </>
  );
}
