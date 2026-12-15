const TOOL_TO_PANEL = {
  smartcrm: 'crm',
};

export function mapToolToPanel(toolId) {
  if (!toolId || typeof toolId !== 'string') return '';
  const clean = toolId.trim().toLowerCase();
  return TOOL_TO_PANEL[clean] || clean;
}

/**
 * Resolve the post-authentication destination from router state or query params.
 * Falls back to '/dashboard' and blocks protocol-relative or cross-origin URLs.
 */
export function getPostAuthRedirect(location) {
  const params = new URLSearchParams(location?.search || '');
  const stateTarget = location?.state?.redirect || location?.state?.from;
  let candidate = null;

  if (typeof stateTarget === 'string') {
    candidate = stateTarget;
  } else if (stateTarget && typeof stateTarget === 'object' && typeof stateTarget.pathname === 'string') {
    candidate = `${stateTarget.pathname}${stateTarget.search || ''}${stateTarget.hash || ''}`;
  } else {
    candidate = params.get('next') || params.get('redirect');
  }

  if (
    typeof candidate === 'string' &&
    candidate.startsWith('/') &&
    !candidate.startsWith('//') &&
    !candidate.startsWith('/auth')
  ) {
    return candidate;
  }

  const toolId = location?.state?.preselectedApp || params.get('tool');
  const panel = mapToolToPanel(toolId);
  if (panel) {
    return `/dashboard?panel=${encodeURIComponent(panel)}`;
  }

  return '/dashboard';
}
