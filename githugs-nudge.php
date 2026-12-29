<?php
/**
 * Plugin Name:       Nudge
 * Plugin URI:        https://githugs.dev/a11y/
 * Description:       Spellcheck for accessibility. It finds the small things that make a post hard to use and helps you fix them right in the editor.
 * Version:           0.3.0
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * Author:            GitHugs
 * Author URI:        https://githugs.dev
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       githugs-nudge
 *
 * @package Githugs_Nudge
 */

defined( 'ABSPATH' ) || exit;

const GITHUGS_NUDGE_VERSION = '0.3.0';

/**
 * Loads the checks and what shows them. Both editors use these.
 */
function githugs_nudge_load_checks() {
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
		'githugs-nudge-featured-image',
		$url . 'js/featured-image.js',
		array( $last, 'wp-api-fetch', 'wp-element' ),
		GITHUGS_NUDGE_VERSION,
		true
	);

	wp_enqueue_script(
		'githugs-nudge-problems',
		$url . 'js/problems.js',
		array( 'githugs-nudge-featured-image', 'wp-a11y', 'wp-components', 'wp-element' ),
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

/**
 * Loads Nudge in the block editor. Your visitors never download any of it.
 */
function githugs_nudge_load_editor() {
	$screen = get_current_screen();

	if ( ! $screen || 'post' !== $screen->base ) {
		return;
	}

	githugs_nudge_load_checks();

	wp_enqueue_script(
		'githugs-nudge-panel',
		plugin_dir_url( __FILE__ ) . 'js/panel.js',
		array( 'githugs-nudge-problems', 'wp-block-editor', 'wp-blocks', 'wp-data', 'wp-editor', 'wp-plugins' ),
		GITHUGS_NUDGE_VERSION,
		true
	);
}
add_action( 'enqueue_block_editor_assets', 'githugs_nudge_load_editor' );

/**
 * If this is a post in the classic editor.
 */
function githugs_nudge_is_classic() {
	$screen = get_current_screen();

	return $screen
		&& 'post' === $screen->base
		&& 'attachment' !== $screen->post_type
		&& ! $screen->is_block_editor()
		&& post_type_supports( $screen->post_type, 'editor' );
}

/**
 * Loads Nudge in the classic editor.
 */
function githugs_nudge_load_classic() {
	if ( ! githugs_nudge_is_classic() ) {
		return;
	}

	githugs_nudge_load_checks();

	wp_enqueue_script(
		'githugs-nudge-classic',
		plugin_dir_url( __FILE__ ) . 'js/classic.js',
		array( 'githugs-nudge-problems', 'editor', 'jquery' ),
		GITHUGS_NUDGE_VERSION,
		true
	);
}
add_action( 'admin_enqueue_scripts', 'githugs_nudge_load_classic' );

/**
 * The Nudge box next to a classic post.
 */
function githugs_nudge_add_box() {
	if ( githugs_nudge_is_classic() ) {
		add_meta_box( 'githugs-nudge', __( 'Nudge', 'githugs-nudge' ), 'githugs_nudge_show_box', null, 'side', 'high' );
	}
}
add_action( 'add_meta_boxes', 'githugs_nudge_add_box' );

/**
 * What goes in the box. js/classic.js fills it in.
 */
function githugs_nudge_show_box() {
	echo '<div id="githugs-nudge-box"></div>';
}

/**
 * A spot above the Publish button for what's left to fix.
 */
function githugs_nudge_add_publish_spot() {
	if ( githugs_nudge_is_classic() ) {
		echo '<div id="githugs-nudge-publish"></div>';
	}
}
add_action( 'post_submitbox_start', 'githugs_nudge_add_publish_spot' );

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
