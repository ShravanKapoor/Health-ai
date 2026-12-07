"use client";
import { useActionState, useState } from "react";
import { deleteAccount, type DeleteState } from "@/app/dashboard/settings/actions";

export function DeleteAccount() {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});
  const [typed, setTyped] = useState("");
  return (
    <form action={action} className="delete-form">
      <div className="field">
        <label htmlFor="confirm">Type DELETE to confirm</label>
        <input id="confirm" name="confirm" autoComplete="off" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} />
      </div>
      {state.error && <p className="err-line" role="alert">{state.error}</p>}
      <button className="btn btn-danger" type="submit" disabled={pending || typed.trim() !== "DELETE"}>
        {pending ? "Deleting…" : "Delete my account forever"}
      </button>
    </form>
  );
}
