import { PageLoader } from "@/components/nav-pending";

/* Пока сервер готовит страницу (переход не из меню или первый заход). */
export default function Loading() {
  return <PageLoader />;
}
