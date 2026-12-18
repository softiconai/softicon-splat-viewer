// The guided tour: Previous and Next glide the camera to each hotspot in turn (its saved view, or one that looks
// at it), with "2 / 7" and the hotspot's title and text. Screen readers hear each stop (role status).
import { Vector3 } from 'three';

const svg = ( d ) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${ d }"/></svg>`;

const make = ( doc, tag, className, parent ) => {
	const el = doc.createElement( tag );
	el.className = className;
	parent?.appendChild( el );
	return el;
};

export default class Tour {
	constructor( viewer ) {
		this.viewer = viewer;
		const doc = viewer.el.ownerDocument;
		const { messages } = viewer;
		this.stops = [];
		this.key = '';
		this.index = -1;
		this.bar = make( doc, 'div', 'alsv_tour', viewer.stage );
		this.bar.setAttribute( 'role', 'group' );
		this.bar.setAttribute( 'aria-label', messages.tour );
		this.bar.hidden = true;
		const button = ( name, step, d ) => {
			const el = make( doc, 'button', 'alsv_tool alsv_tour_' + name, this.bar );
			el.type = 'button';
			el.innerHTML = svg( d );
			el.setAttribute( 'aria-label', messages[ name ] );
			el.title = messages[ name ];
			el.addEventListener( 'click', () => this.go( step ) );
			return el;
		};
		button( 'previous', -1, 'M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z' );
		this.status = make( doc, 'div', 'alsv_tour_status', this.bar );
		this.status.setAttribute( 'role', 'status' );
		this.count = make( doc, 'span', 'alsv_tour_count', this.status );
		this.title = make( doc, 'span', 'alsv_tour_title', this.status );
		this.text = make( doc, 'span', 'alsv_tour_text', this.status );
		button( 'next', 1, 'M8.6 5.4 10 4l8 8-8 8-1.4-1.4 6.6-6.6z' );
		this.show();
	}

	// on or off, and the stops: the hotspots shown on the page, in their order
	set( on, hotspots ) {
		const stops = on ? hotspots.filter( ( spot ) => ! spot.draft ) : [];
		const key = JSON.stringify( stops );
		if ( key !== this.key ) {
			this.key = key;
			this.stops = stops;
			this.restart();
		}
		this.bar.hidden = ! stops.length;
	}

	// back before the first stop
	restart() {
		this.index = -1;
		this.viewer.spots.mark( null );
		this.show();
	}

	go( step ) {
		const viewer = this.viewer;
		const count = this.stops.length;
		if ( ! count || ! viewer.ready ) {
			return;
		}
		this.index = this.index < 0 && step < 0 ? count - 1 : ( this.index + step + count ) % count;
		const spot = this.stops[ this.index ];
		// the visitor moved the view: later changes keep it, and turning on its own stops
		viewer.touched = true;
		viewer.stopSpin();
		const { position, target } = this.viewOf( spot );
		viewer.glideTo( position, target, 1400 );
		viewer.spots.mark( spot.id );
		this.show();
	}

	// the hotspot's saved view; without one, a view that looks at it: around the scan from outside, on its side,
	// and inside it from where the camera stands
	viewOf( spot ) {
		const viewer = this.viewer;
		if ( spot.view ) {
			return { position: new Vector3( ...spot.view.position ), target: new Vector3( ...spot.view.target ) };
		}
		const point = new Vector3( ...spot.position ).applyMatrix4( viewer.mesh.matrixWorld );
		if ( viewer.walking() ) {
			return { position: viewer.camera.position.clone(), target: point };
		}
		const center = viewer.box().getCenter( new Vector3() );
		const out = point.clone().sub( center );
		if ( out.lengthSq() < 1e-9 ) {
			out.copy( viewer.camera.position ).sub( center );
		}
		out.normalize().multiplyScalar( viewer.radius * 1.1 ).add( new Vector3( 0, viewer.radius * 0.15, 0 ) );
		return { position: point.clone().add( out ), target: point };
	}

	// "2 / 7" and the stop's title and text; before the first stop, the tour's name
	show() {
		const { messages } = this.viewer;
		const spot = this.stops[ this.index ];
		this.count.textContent = spot ? messages.stop( this.index + 1, this.stops.length ) : messages.tour;
		this.title.textContent = spot ? spot.title || ( 'link' === spot.type ? spot.url : messages.spot( this.index + 1 ) ) : '';
		this.text.textContent = spot && 'info' === spot.type ? spot.text : '';
		this.title.hidden = ! this.title.textContent;
		this.text.hidden = ! this.text.textContent;
	}

	destroy() {
		this.bar.remove();
	}
}
