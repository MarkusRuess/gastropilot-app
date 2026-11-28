import test from 'node:test';
import assert from 'node:assert/strict';
import { parseWordPressFeed, eligibleFeedItems, draftBody } from './rss-ingest.mjs';

const feedUrl='https://example.test/feed/';
const xml=(extra='')=>`<?xml version="1.0"?><rss><channel><item><title><![CDATA[New cake post]]></title><link>https://example.test/story/</link><guid>https://example.test/story/</guid><pubDate>Sat, 28 Nov 2026 10:00:00 +0000</pubDate><content:encoded><![CDATA[<p>Fresh &amp; local</p><img src="https://example.test/wp-content/uploads/2026/cake.jpg"/>]]></content:encoded>${extra}</item></channel></rss>`;

test('parses WordPress title, excerpt, original uploads image and source URL',()=>{
 const [item]=parseWordPressFeed(xml(),feedUrl);
 assert.equal(item.title,'New cake post');
 assert.equal(item.excerpt,'Fresh & local');
 assert.equal(item.imageUrl,'https://example.test/wp-content/uploads/2026/cake.jpg');
 assert.equal(item.sourceUrl,'https://example.test/story/');
 assert.equal(draftBody(item),'New cake post\\n\\nFresh & local\\n\\nhttps://example.test/story/');
});

test('rejects external links, non-HTTPS assets and images outside WordPress uploads',()=>{
 const hostile=xml().replace('https://example.test/wp-content/uploads/2026/cake.jpg','https://attacker.test/cake.jpg');
 assert.equal(parseWordPressFeed(hostile,feedUrl).length,0);
 assert.equal(parseWordPressFeed(xml().replace('https://example.test/wp-content/uploads/2026/cake.jpg','http://example.test/wp-content/uploads/cake.jpg'),feedUrl).length,0);
 assert.equal(parseWordPressFeed(xml().replace('/wp-content/uploads/2026/cake.jpg','/uploads/cake.jpg'),feedUrl).length,0);
});

test('deduplicates source URLs and only returns newly published items',()=>{
 const duplicate=xml().replace('</channel>',xml().match(/<item>[\\s\\S]*?<\\/item>/)[0]+'</channel>');
 const parsed=parseWordPressFeed(duplicate,feedUrl);
 assert.equal(parsed.length,1);
 assert.equal(eligibleFeedItems(parsed,'2026-11-28T09:00:00.000Z').length,1);
 assert.equal(eligibleFeedItems(parsed,'2026-11-28T11:00:00.000Z').length,0);
 assert.equal(eligibleFeedItems(parsed,null).length,1);
});

test('rejects non-feed endpoints',()=>assert.throws(()=>parseWordPressFeed(xml(),'https://example.test/private/')));
