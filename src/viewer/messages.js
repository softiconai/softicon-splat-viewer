import { __, sprintf } from '@wordpress/i18n';

// the viewer's words; the lazy viewer chunk cannot call __(), so view.js hands these over
const messages = {
	// with a number: sprintf here, so a translation may write %1$s
	loading: ( percent ) => sprintf(
		// translators: %s: how much of the 3D scan has loaded, like 40%
		__( 'Loading the 3D scan… %s', 'softicon-splat-viewer' ),
		percent + '%'
	),
	noWebgl: __( 'This browser cannot show 3D scans (WebGL 2 is off or missing).', 'softicon-splat-viewer' ),
	failed: __( 'The 3D scan could not be loaded.', 'softicon-splat-viewer' ),
	label: __( '3D scan. Drag or use the arrow keys to turn it; scroll, pinch or + and − to zoom.', 'softicon-splat-viewer' ),
	walkLabel: __( '3D scan of a place. Drag to look around; walk with W, A, S, D or the arrow keys, or with two fingers.', 'softicon-splat-viewer' ),
	spot: ( number ) => sprintf(
		// translators: %d: the hotspot's number on the 3D scan
		__( 'Hotspot %d', 'softicon-splat-viewer' ),
		number
	),
	close: __( 'Close', 'softicon-splat-viewer' ),
	start: __( 'View in 3D', 'softicon-splat-viewer' ),
	// the visitor's buttons
	reset: __( 'Back to the start view', 'softicon-splat-viewer' ),
	fullscreen: __( 'Full screen', 'softicon-splat-viewer' ),
	hotspots: __( 'Show the hotspots', 'softicon-splat-viewer' ),
	autoRotate: __( 'Turn on its own', 'softicon-splat-viewer' ),
	walk: __( 'Walk inside', 'softicon-splat-viewer' ),
	measure: __( 'Measure', 'softicon-splat-viewer' ),
	// the guided tour through the hotspots
	tour: __( 'Guided tour', 'softicon-splat-viewer' ),
	previous: __( 'Previous hotspot', 'softicon-splat-viewer' ),
	next: __( 'Next hotspot', 'softicon-splat-viewer' ),
	stop: ( number, count ) => sprintf(
		// translators: 1: the tour stop shown now, 2: how many stops the tour has
		__( '%1$d / %2$d', 'softicon-splat-viewer' ),
		number,
		count
	),
	// the ruler
	measureHint: __( 'Click two points on the scan to measure between them. With the keyboard: turn the scan, then Enter marks the middle of the view. Esc stops.', 'softicon-splat-viewer' ),
	measureNext: __( 'Now click the second point.', 'softicon-splat-viewer' ),
	measureMiss: __( 'No scan there. Click on the scan itself.', 'softicon-splat-viewer' ),
	distance: ( size ) => sprintf(
		// translators: %s: a measured length with its unit, like 38 cm
		__( 'About %s', 'softicon-splat-viewer' ),
		size
	),
};

export default messages;
