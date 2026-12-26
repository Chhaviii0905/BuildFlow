
import Swal from "sweetalert2";

export const confirmAction = (
  title: string,
  text: string,
  confirmButtonText = "Confirm",
  confirmButtonColor = "#4940a9"
) => {
  return Swal.fire({
    title,
    text,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: "Cancel",
    confirmButtonColor,
    cancelButtonColor: "#6c757d",
    reverseButtons: true,
    focusCancel: true
  });
};

export const showSuccess = (title: string, text?: string) => {
  return Swal.fire({
    title,
    text,
    icon: "success",
    confirmButtonColor: "#4940a9"
  });
};

export const showError = (title: string, text?: string) => {
  return Swal.fire({
    title,
    text,
    icon: "error",
    confirmButtonColor: "#4940a9"
  });
};

export const showToast = (
  title: string,
  icon: "success" | "error" | "warning" | "info" = "success"
) => {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon,
    title,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true
  });
};
