export type PortalWork = 'time' | 'training' | 'document' | 'wellbeing'

/**
 * Reports a business state reached inside a workspace to the shared journey
 * rail. The rail only reflects the state; it never drives the workspace.
 */
export function reportPortalProgress(work: PortalWork, step: number) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('portal-workflow-progress', {
    detail: { work, step },
  }))
}
