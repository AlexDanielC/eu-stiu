export function AdminPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-accent-700">Administrare</p>
      <h1 className="mt-1 text-3xl font-bold text-navy-900">Panou de administrare</h1>
      <div className="mt-6 rounded-2xl border border-dashed border-navy-200 bg-white p-6 text-navy-800">
        <p className="font-semibold">Aici vei adăuga și edita categorii, lecții și scenarii.</p>
        <p className="mt-1 text-sm text-navy-700">Editorul este planificat pentru o etapă următoare. Deocamdată, pagina confirmă că ai rol de admin.</p>
      </div>
    </div>
  );
}
