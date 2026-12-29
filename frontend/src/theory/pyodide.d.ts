// the package has no types for this part of it
declare module 'pyodide/pyodide.asm.mjs' {
  const createPyodideModule: NonNullable<NonNullable<Parameters<typeof import('pyodide').loadPyodide>[0]>['createPyodideModule']>
  export default createPyodideModule
}
