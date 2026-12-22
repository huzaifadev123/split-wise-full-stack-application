import { useContext } from "react";
import { ToastContext } from "./toast-context.js";

export default function useToast() {
  return useContext(ToastContext);
}
