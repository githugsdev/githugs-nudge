<?php
/**
 * Plugin Name:       GitHugs Nudge: Accessibility Checker
 * Plugin URI:        https://githugs.dev/wcag/nudge/
 * Description:       Spellcheck for accessibility. It finds the small things that make a post hard to use and helps you fix them right in the classic editor.
 * Version:           0.4.1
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

const GITHUGS_NUDGE_VERSION = '0.4.1';

// ==================== WHERE IT SHOWS UP ====================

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
 * The Nudge box next to your post.
 */
function githugs_nudge_add_box() {
	if ( githugs_nudge_is_classic() ) {
		add_meta_box( 'githugs-nudge', __( 'Nudge', 'githugs-nudge' ), 'githugs_nudge_show_box', null, 'side', 'high' );
	}
}
add_action( 'add_meta_boxes', 'githugs_nudge_add_box' );

/**
 * What goes in the box. js/box.js fills it in.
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

// ==================== LOADING IT ====================

/**
 * Loads one file from the js folder and gives back its name so the next one can wait for it.
 *
 * @param string   $file  The file with no ending, like checks/alt-text.
 * @param string[] $needs What has to load first.
 */
function githugs_nudge_add_script( $file, $needs ) {
	$name = 'githugs-nudge-' . basename( $file );

	wp_enqueue_script( $name, plugins_url( "js/$file.js", __FILE__ ), $needs, GITHUGS_NUDGE_VERSION, true );

	return $name;
}

/**
 * Loads Nudge next to your post. Your visitors never download any of it.
 */
function githugs_nudge_load() {
	if ( ! githugs_nudge_is_classic() ) {
		return;
	}

	wp_enqueue_style( 'githugs-nudge', plugins_url( 'css/nudge.css', __FILE__ ), array(), GITHUGS_NUDGE_VERSION );

	$last = githugs_nudge_add_script( 'nudge', array( 'wp-i18n' ) );
	githugs_nudge_add_spanish( $last );

	// Every file in js/checks is a check, so adding one is adding a file.
	foreach ( glob( __DIR__ . '/js/checks/*.js' ) as $check ) {
		$last = githugs_nudge_add_script( 'checks/' . basename( $check, '.js' ), array( $last ) );
	}

	$last = githugs_nudge_add_script( 'editor', array( $last, 'editor', 'jquery' ) );
	$last = githugs_nudge_add_script( 'featured-image', array( $last, 'wp-api-fetch' ) );
	githugs_nudge_add_script( 'box', array( $last, 'wp-a11y' ) );
}
add_action( 'admin_enqueue_scripts', 'githugs_nudge_load' );

/**
 * One Spanish file covers every kind of Spanish WordPress has.
 *
 * @param string $script The script that needs the words.
 */
function githugs_nudge_add_spanish( $script ) {
	if ( 0 !== strpos( determine_locale(), 'es' ) ) {
		return;
	}

	$words = wp_json_file_decode( __DIR__ . '/languages/es.json', array( 'associative' => true ) );

	if ( $words ) {
		wp_add_inline_script(
			$script,
			sprintf( 'wp.i18n.setLocaleData( %s, "githugs-nudge" );', wp_json_encode( $words ) ),
			'before'
		);
	}
}
