import { Suspense } from "react";
import { CobroView } from "./CobroView";

// El id es dato de runtime: se lee dentro de un Suspense (Cache Components).
export default function CobroPage({ params }: PageProps<"/cobro/[id]">) {
  return (
    <Suspense fallback={<p className="label p-8 text-center">Cargando cobro…</p>}>
      <CobroView params={params} />
    </Suspense>
  );
}
