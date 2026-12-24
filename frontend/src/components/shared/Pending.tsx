/** Pending.tsx — shown where a theory engine function isn't written yet */
export function Pending({ fn }: { fn: string }) {
  return <p className="pending">Needs <code>{fn}()</code> in the theory engine</p>
}
