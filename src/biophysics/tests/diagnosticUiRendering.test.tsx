import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SaltatoryViewer } from '../../components/SaltatoryViewer';
import { LiveTest100ms } from '../../components/LiveTest100ms';
import { ActionPotentialViewer } from '../../components/ActionPotentialViewer';
import { VerificationConsole } from '../../components/VerificationConsole';
import { BrainDialogue } from '../../components/BrainDialogue';
import { VisualEvidence } from '../../components/VisualEvidence';

test('visual evidence UI exposes source inspection rather than claiming human vision', () => {
  const html = renderToStaticMarkup(<VisualEvidence report={{ version: 1, artifactId: 'test', sourceSha256: 'test',
    pageCount: 1, languageCodes: ['eng','ben','ara'], modelRevision: 'test', warnings: [],
    fullVisualUnderstanding: false, completeTextCoverage: false, allPagesHaveAcceptedText: false, pages: [] }} />);
  assert.ok(html.includes('মূল পৃষ্ঠা ও OCR মিলিয়ে দেখুন'));
  assert.ok(!html.includes('সব ভাষা শতভাগ সঠিক'));
});

test('chat exposes explicit learning/recall and replay controls with truthful scope', () => {
  const html = renderToStaticMarkup(<BrainDialogue />);
  assert.ok(html.includes('মনে রাখো: আমার নাম = আকাশ'));
  assert.ok(html.includes('মনে করো: আমার নাম'));
  assert.ok(html.includes('স্মৃতি replay / অবস্থা দেখুন'));
  assert.ok(html.includes('পূর্ণ মানব মস্তিষ্কের সমতুল্য হওয়ার প্রমাণ নয়'));
});

test('axon UI renders measured conduction, without inventing missing results or biological validation', () => {
  const html = renderToStaticMarkup(<SaltatoryViewer />);
  assert.ok(html.includes('সব নোডে স্পাইক পাওয়া গেছে'));
  assert.ok(!html.includes('পরিমাপ হয়নি'));
  assert.ok(html.includes('২x gate পাশ'));
  assert.ok(!html.includes('২x gate পাশ হয়নি'));
  assert.ok(html.includes('cortical-geometry HH hybrid'));
  assert.ok(!html.includes('০.০২ nF'));
  assert.ok(!html.includes('সম্পূর্ণ অক্ষত স্পাইক রিজেনারেশন'));
  assert.ok(!html.includes('NaN'));
});

test('passive and ATP viewers render their updated measured results', () => {
  const passive = renderToStaticMarkup(<LiveTest100ms />);
  const active = renderToStaticMarkup(<ActionPotentialViewer />);
  assert.ok(passive.includes('-60.82'));
  assert.ok(passive.includes('-67.95'));
  assert.ok(!active.includes('NaN'));
  assert.ok(active.includes('33.03') || active.includes('33.0'));
});

test('verification console cannot label a software-suite pass as proof of a complete human brain', () => {
  const html = renderToStaticMarkup(<VerificationConsole />);
  assert.ok(html.includes('পূর্ণ biological validation বা মানব মস্তিষ্কের প্রমাণ নয়'));
  assert.ok(!html.includes('সমস্ত সেলুলার, আণবিক ও সার্কিট মেকানিজমের লাইভ বৈজ্ঞানিক প্রমাণ'));
});
