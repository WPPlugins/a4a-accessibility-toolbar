<?php
/**
 * Plugin Name:       a4a Accessibility Toolbar
 * Description:       An accessibility toolbar for visitors: text size, line and letter spacing, readable font, high and inverted contrast, grayscale, hide images, underlined links, highlighted headings, strong focus outline, big cursor, reading guide, stop animations. Built to WCAG 2.2 AA. It does not make a site accessible - the site itself has to be.
 * Version:           0.7.0
 * Author:            a4a by WebDHM
 * Author URI:        https://www.a4a.co.il
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Text Domain:       a4a-accessibility-toolbar
 * Domain Path:       /languages
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'A4ATB_VERSION', '0.7.0' );

/*
 * Loader: the widget with its config. Settings > Accessibility Toolbar holds the button position;
 * the statement link is found by a4atb_statement_id() (filter a4atb_config to override).
 */

/** Button positions the settings page offers, value => label. */
function a4atb_positions() {
	return [
		'bottom-start' => __( 'Bottom, on the side where reading starts (right on Hebrew pages, left on English pages)', 'a4a-accessibility-toolbar' ),
		'bottom-end'   => __( 'Bottom, on the side where reading ends (left on Hebrew pages, right on English pages)', 'a4a-accessibility-toolbar' ),
		'bottom-right' => __( 'Bottom right, on every page', 'a4a-accessibility-toolbar' ),
		'bottom-left'  => __( 'Bottom left, on every page', 'a4a-accessibility-toolbar' ),
	];
}

/**
 * The stored settings. Migrates the pre-0.6.0 option name ('a4a_toolbar_options')
 * once, so installs upgrading from an earlier version keep their saved settings.
 */
function a4atb_get_options() {
	$opts = get_option( 'a4atb_options', null );
	if ( null === $opts ) {
		$legacy = get_option( 'a4a_toolbar_options', null );
		if ( null !== $legacy ) {
			update_option( 'a4atb_options', $legacy );
			delete_option( 'a4a_toolbar_options' );
			$opts = $legacy;
		}
	}
	return wp_parse_args( (array) $opts, [ 'position' => 'bottom-start', 'credit' => 0 ] );
}

/**
 * The accessibility statement page: the published page that holds the statement plugin's
 * widget or [ase_statement] shortcode (any slug, e.g. Hebrew), else the slug "accessibility-statement".
 * Cached; cleared whenever a page is saved or deleted.
 */
function a4atb_statement_id() {
	$id = get_transient( 'a4atb_statement_id' );
	if ( false !== $id ) {
		return (int) $id;
	}
	global $wpdb;
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- no core API finds a page by an embedded shortcode/widget; the result is cached in a transient (set below, cleared on page save/delete).
	$id = (int) $wpdb->get_var(
		"SELECT p.ID FROM {$wpdb->posts} p
		LEFT JOIN {$wpdb->postmeta} m ON m.post_id = p.ID AND m.meta_key = '_elementor_data'
		WHERE p.post_type = 'page' AND p.post_status = 'publish'
		AND ( p.post_content LIKE '%[ase\\_statement%' OR m.meta_value LIKE '%\"widgetType\":\"ase\\_accessibility\\_statement\"%' OR m.meta_value LIKE '%[ase\\_statement%' )
		ORDER BY p.ID LIMIT 1"
	);
	if ( ! $id ) {
		$page = get_page_by_path( 'accessibility-statement' );
		$id   = $page && 'publish' === $page->post_status ? $page->ID : 0;
	}
	set_transient( 'a4atb_statement_id', $id, DAY_IN_SECONDS );
	return $id;
}
foreach ( [ 'save_post_page', 'deleted_post', 'trashed_post' ] as $a4atb_hook ) {
	add_action( $a4atb_hook, function () {
		delete_transient( 'a4atb_statement_id' );
	} );
}

/**
 * Front-end widget UI strings, keyed by the JS string key. English here is the source;
 * translations come from the site's language pack (translate.wordpress.org). Only the
 * current locale's set is injected (as window.a4aToolbarI18n), so assets/a4a-toolbar.js
 * carries English alone and each visitor downloads just their own language.
 *
 * The text domain is a string literal in every call on purpose: the i18n tools only
 * extract __() whose domain is literal. Keys must match EN in assets/a4a-toolbar.js.
 */
function a4atb_i18n_strings() {
	return [
		'button'        => __( 'Accessibility menu', 'a4a-accessibility-toolbar' ),
		'label'         => __( 'Accessibility', 'a4a-accessibility-toolbar' ),
		'title'         => __( 'Accessibility settings', 'a4a-accessibility-toolbar' ),
		'close'         => __( 'Close', 'a4a-accessibility-toolbar' ),
		'fontSize'      => __( 'Text size', 'a4a-accessibility-toolbar' ),
		'smaller'       => __( 'Smaller', 'a4a-accessibility-toolbar' ),
		'larger'        => __( 'Larger', 'a4a-accessibility-toolbar' ),
		/* translators: %s is the current text-size percentage, e.g. 150%. */
		'fontStatus'    => __( 'Text size: %s', 'a4a-accessibility-toolbar' ),
		'lineSpacing'   => __( 'Line spacing', 'a4a-accessibility-toolbar' ),
		'letterSpacing' => __( 'Letter spacing', 'a4a-accessibility-toolbar' ),
		'contrast'      => __( 'High contrast', 'a4a-accessibility-toolbar' ),
		'links'         => __( 'Underline links', 'a4a-accessibility-toolbar' ),
		'focus'         => __( 'Strong focus outline', 'a4a-accessibility-toolbar' ),
		'motion'        => __( 'Stop animations', 'a4a-accessibility-toolbar' ),
		'readableFont'  => __( 'Readable font', 'a4a-accessibility-toolbar' ),
		'invert'        => __( 'Inverted colours', 'a4a-accessibility-toolbar' ),
		'grayscale'     => __( 'Grayscale', 'a4a-accessibility-toolbar' ),
		'hideImages'    => __( 'Hide images', 'a4a-accessibility-toolbar' ),
		'headings'      => __( 'Highlight headings', 'a4a-accessibility-toolbar' ),
		'cursorDark'    => __( 'Big dark cursor', 'a4a-accessibility-toolbar' ),
		'cursorLight'   => __( 'Big light cursor', 'a4a-accessibility-toolbar' ),
		'guide'         => __( 'Reading guide', 'a4a-accessibility-toolbar' ),
		'groupText'     => __( 'Text', 'a4a-accessibility-toolbar' ),
		'groupDisplay'  => __( 'Colours and display', 'a4a-accessibility-toolbar' ),
		'groupNav'      => __( 'Navigation and reading', 'a4a-accessibility-toolbar' ),
		'closed'        => __( 'Accessibility menu closed', 'a4a-accessibility-toolbar' ),
		'reset'         => __( 'Reset settings', 'a4a-accessibility-toolbar' ),
		'resetDone'     => __( 'Settings were reset', 'a4a-accessibility-toolbar' ),
		'statement'     => __( "This site's accessibility statement", 'a4a-accessibility-toolbar' ),
		'credit'        => __( 'a4a accessibility toolbar', 'a4a-accessibility-toolbar' ),
		'shortcut'      => __( 'Open and close from anywhere on the page:', 'a4a-accessibility-toolbar' ),
	];
}

add_action( 'wp_enqueue_scripts', function () {
	$statement = a4atb_statement_id();
	$options   = a4atb_get_options();
	$config    = apply_filters( 'a4atb_config', [
		'statementUrl' => $statement ? get_permalink( $statement ) : '',
		'position'     => $options['position'],
		'credit'       => ! empty( $options['credit'] ),
	] );

	wp_enqueue_script( 'a4atb-toolbar', plugins_url( 'assets/a4a-toolbar.js', __FILE__ ), [], A4ATB_VERSION, [ 'in_footer' => true, 'strategy' => 'defer' ] );
	wp_add_inline_script( 'a4atb-toolbar', 'window.a4aToolbarConfig = ' . wp_json_encode( $config ) . ';', 'before' );

	// Inject only the active locale's UI strings. English is the built-in default in the
	// script itself, so English sites need nothing extra and no site bundles every language.
	if ( 0 !== strpos( determine_locale(), 'en' ) ) {
		wp_add_inline_script( 'a4atb-toolbar', 'window.a4aToolbarI18n = ' . wp_json_encode( a4atb_i18n_strings() ) . ';', 'before' );
	}
} );

/* ------------------------------------------------------------------ Settings > Accessibility Toolbar */

add_action( 'admin_init', function () {
	register_setting( 'a4atb_group', 'a4atb_options', [
		'type'              => 'array',
		'sanitize_callback' => function ( $in ) {
			$position = isset( $in['position'] ) ? sanitize_key( $in['position'] ) : '';
			return [
				'position' => isset( a4atb_positions()[ $position ] ) ? $position : 'bottom-start',
				'credit'   => empty( $in['credit'] ) ? 0 : 1,
			];
		},
	] );
} );

add_action( 'admin_menu', function () {
	add_options_page(
		__( 'Accessibility Toolbar', 'a4a-accessibility-toolbar' ),
		__( 'Accessibility Toolbar', 'a4a-accessibility-toolbar' ),
		'manage_options',
		'a4atb',
		'a4atb_settings_page'
	);
} );

add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), function ( $links ) {
	array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=a4atb' ) ) . '">' . esc_html__( 'Settings', 'a4a-accessibility-toolbar' ) . '</a>' );
	return $links;
} );

function a4atb_settings_page() {
	$options   = a4atb_get_options();
	$statement = a4atb_statement_id();
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Accessibility Toolbar', 'a4a-accessibility-toolbar' ); ?></h1>
		<p><?php esc_html_e( 'The toolbar lets visitors adjust how the site is displayed. It does not make the site accessible - the site itself has to be.', 'a4a-accessibility-toolbar' ); ?></p>
		<form method="post" action="options.php">
			<?php settings_fields( 'a4atb_group' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><?php esc_html_e( 'Button position', 'a4a-accessibility-toolbar' ); ?></th>
					<td>
						<fieldset>
							<legend class="screen-reader-text"><?php esc_html_e( 'Button position', 'a4a-accessibility-toolbar' ); ?></legend>
							<?php foreach ( a4atb_positions() as $value => $label ) : ?>
								<label><input type="radio" name="a4atb_options[position]" value="<?php echo esc_attr( $value ); ?>" <?php checked( $options['position'], $value ); ?>> <?php echo esc_html( $label ); ?></label><br>
							<?php endforeach; ?>
							<p class="description"><?php esc_html_e( 'Pick a corner where the button does not cover other floating buttons (chat, back to top) or content. If they sit on the same side in every language, use a fixed side.', 'a4a-accessibility-toolbar' ); ?></p>
						</fieldset>
					</td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Accessibility statement', 'a4a-accessibility-toolbar' ); ?></th>
					<td>
						<?php if ( $statement ) : ?>
							<a href="<?php echo esc_url( get_permalink( $statement ) ); ?>"><?php echo esc_html( get_the_title( $statement ) ); ?></a>
							<p class="description"><?php esc_html_e( 'Linked from the toolbar. Found automatically: the page that shows the accessibility statement.', 'a4a-accessibility-toolbar' ); ?></p>
						<?php else : ?>
							<p><strong><?php esc_html_e( 'No accessibility statement page was found.', 'a4a-accessibility-toolbar' ); ?></strong></p>
							<p class="description"><?php esc_html_e( 'Publish a page with the Accessibility Statement widget or the [ase_statement] shortcode, and the toolbar will link to it.', 'a4a-accessibility-toolbar' ); ?></p>
						<?php endif; ?>
					</td>
				</tr>
				<tr>
					<th scope="row"><?php esc_html_e( 'Credit line', 'a4a-accessibility-toolbar' ); ?></th>
					<td>
						<label><input type="checkbox" name="a4atb_options[credit]" value="1" <?php checked( ! empty( $options['credit'] ) ); ?>> <?php esc_html_e( 'Show a small "a4a accessibility toolbar" credit inside the toolbar.', 'a4a-accessibility-toolbar' ); ?></label>
						<p class="description"><?php esc_html_e( 'Off by default. Turn it on to help others discover the toolbar; it is never shown unless you enable it.', 'a4a-accessibility-toolbar' ); ?></p>
					</td>
				</tr>
			</table>
			<?php submit_button(); ?>
		</form>
	</div>
	<?php
}
