import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { RangeControl } from '@wordpress/components';
import { FieldHead, Panel, Reset, ToggleRow } from '../../../vendor/softicon-tools/components/Panels';
import { cleanCrop } from '../../../utils/data';

const AXES = [ 'X', 'Y', 'Z' ];

const round = ( value ) => Math.round( value * 1000 ) / 1000;

// The bounds the sliders move in (the viewer's "bounds": the scan's splats, without far-off strays), asked for
// again until the preview has loaded the scan
const useBounds = ( ask, on, url ) => {
	const [ bounds, setBounds ] = useState( null );
	useEffect( () => {
		setBounds( null );
		if ( ! on ) {
			return;
		}
		let stop = false;
		const tryAgain = async ( tries ) => {
			const answer = await ask( 'bounds' );
			if ( stop ) {
				return;
			}
			if ( answer?.min && answer?.max ) {
				setBounds( { min: answer.min, max: answer.max } );
			} else if ( tries > 0 ) {
				window.setTimeout( () => ! stop && tryAgain( tries - 1 ), 1000 );
			}
		};
		tryAgain( 30 );
		return () => {
			stop = true;
		};
	}, [ ask, on, url ] );
	return bounds;
};

// hides the splats outside a box (table, floor, floaters) when drawing; the file stays as it is
const CropPanel = ( { attributes, setAttributes, scan, ask } ) => {
	const on = !! attributes.crop;
	const bounds = useBounds( ask, on, scan.file.url );
	// the stored box, when it is one
	const box = cleanCrop( { crop: true, cropBox: attributes.cropBox } );

	// turned on without a box: the whole scan, once the preview knows its size
	useEffect( () => {
		if ( on && bounds && ! box ) {
			setAttributes( { cropBox: { min: bounds.min, max: bounds.max } } );
		}
	}, [ on, bounds, box, setAttributes ] );

	const shown = box || bounds;
	const set = ( end, index, value ) => {
		const next = { min: [ ...shown.min ], max: [ ...shown.max ] };
		const gap = Math.max( ( bounds ? bounds.max[ index ] - bounds.min[ index ] : 1 ) / 1000, 0.001 );
		// each side stays on its own side of the other
		next[ end ][ index ] = round( 'min' === end ? Math.min( value, next.max[ index ] - gap ) : Math.max( value, next.min[ index ] + gap ) );
		setAttributes( { cropBox: next } );
	};

	return <Panel id="crop" title={ __( 'Crop', 'softicon-splat-viewer' ) }>
		<ToggleRow
			label={ __( 'Crop the scan', 'softicon-splat-viewer' ) }
			tip={ __( 'Hides what is outside a box, such as the table, the floor or stray specks around a scanned object. The file is not changed and still loads whole; to make it smaller, cut it in a splat editor such as SuperSplat and save it as .spz.', 'softicon-splat-viewer' ) }
			checked={ on }
			onChange={ ( crop ) => setAttributes( { crop } ) }
		/>
		{ on && ! shown && <p className="alsvHelp">{ __( 'Waiting for the scan to load in the preview…', 'softicon-splat-viewer' ) }</p> }
		{ on && shown && <>
			<FieldHead
				label={ __( 'Box', 'softicon-splat-viewer' ) }
				tip={ __( 'Along the scan\'s own axes, so they turn with it. Move a slider and watch the preview: what leaves the box disappears.', 'softicon-splat-viewer' ) }
				action={ <Reset disabled={ ! bounds } onClick={ () => setAttributes( { cropBox: { min: bounds.min, max: bounds.max } } ) } /> }
			/>
			{ AXES.map( ( axis, index ) => {
				// the sliders' range: the scan's, and the stored box when it reaches further
				const min = Math.min( bounds ? bounds.min[ index ] : shown.min[ index ], shown.min[ index ] );
				const max = Math.max( bounds ? bounds.max[ index ] : shown.max[ index ], shown.max[ index ] );
				const step = Math.max( round( ( max - min ) / 200 ), 0.001 );
				return [ 'min', 'max' ].map( ( end ) => <RangeControl
					key={ axis + end }
					label={ 'min' === end
						? sprintf(
							// translators: %s: an axis, X, Y or Z
							__( '%s from', 'softicon-splat-viewer' ),
							axis
						)
						: sprintf(
							// translators: %s: an axis, X, Y or Z
							__( '%s to', 'softicon-splat-viewer' ),
							axis
						) }
					value={ shown[ end ][ index ] }
					min={ min }
					max={ max }
					step={ step }
					onChange={ ( value ) => set( end, index, Number( value ) ) }
					__nextHasNoMarginBottom
					__next40pxDefaultSize
				/> );
			} ) }
		</> }
	</Panel>;
};

export default CropPanel;
