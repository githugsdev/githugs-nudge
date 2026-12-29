<?php
/**
 * Plugin Name:       Nudge
 * Plugin URI:        https://githugs.dev/a11y/
 * Description:       Spellcheck for accessibility. It finds the small things that make a post hard to use and helps you fix them right in the editor.
 * Version:           0.1.0
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * Author:            Kire Góngora
 * Author URI:        https://githugs.dev
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       githugs-nudge
 *
 * @package Githugs_Nudge
 */

defined( 'ABSPATH' ) || exit;

const GITHUGS_NUDGE_VERSION = '0.1.0';

/**
 * Loads Nudge in the post and page editor. Your visitors never download any of it.
 */
function githugs_nudge_load_editor() {
	$screen = get_current_screen();

	if ( ! $screen || 'post' !== $screen->base ) {
		return;
	}

	$url = plugin_dir_url( __FILE__ );

	wp_enqueue_script(
		'githugs-nudge',
		$url . 'js/nudge.js',
		array( 'wp-i18n' ),
		GITHUGS_NUDGE_VERSION,
		true
	);

	githugs_nudge_load_spanish();

	// Every file in js/checks is a check, so adding one is adding a file.
	$last = 'githugs-nudge';

	foreach ( glob( __DIR__ . '/js/checks/*.js' ) as $file ) {
		$handle = 'githugs-nudge-' . basename( $file, '.js' );
		wp_enqueue_script( $handle, $url . 'js/checks/' . basename( $file ), array( $last ), GITHUGS_NUDGE_VERSION, true );
		$last = $handle;
	}

	wp_enqueue_script(
		'githugs-nudge-panel',
		$url . 'js/panel.js',
		array( $last, 'wp-a11y', 'wp-block-editor', 'wp-blocks', 'wp-components', 'wp-data', 'wp-editor', 'wp-element', 'wp-plugins' ),
		GITHUGS_NUDGE_VERSION,
		true
	);

	wp_enqueue_style(
		'githugs-nudge',
		$url . 'css/nudge.css',
		array( 'wp-components' ),
		GITHUGS_NUDGE_VERSION
	);
}
add_action( 'enqueue_block_editor_assets', 'githugs_nudge_load_editor' );

/**
 * One Spanish file covers every kind of Spanish WordPress has.
 */
function githugs_nudge_load_spanish() {
	if ( 0 !== strpos( determine_locale(), 'es' ) ) {
		return;
	}

	$words = wp_json_file_decode( __DIR__ . '/languages/es.json', array( 'associative' => true ) );

	if ( $words ) {
		wp_add_inline_script(
			'githugs-nudge',
			sprintf( 'wp.i18n.setLocaleData( %s, "githugs-nudge" );', wp_json_encode( $words ) ),
			'before'
		);
	}
}
