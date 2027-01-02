import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ArrowBigDown, ArrowBigUp, Check, ChevronDown, ExternalLink, EyeOff, Flag, Globe, ImagePlus, MessageCircle, Search, Send, Share2, ShieldAlert, ShieldCheck, Trash2, X, ScanSearch, Hash} from 'lucide-react';
import {
  askCommunityAI,
  castPostVote,
  COMMUNITY_TOPICS,
  type CommunityAIResponse,
  type CommunityPost,
  type CommunityReply,
  type CommunityTopic,
  compressImageFile,
  createPost,
  createReply,
  deletePost,
  deleteReply,
  fetchRepliesOnce,
  fetchUserReportedPostIds,
  fetchUserVotes,
  formatRelativeTime,
  REPORT_REASONS,
  reportPost,
  type ReportReason,
  sanitizeAvatarUrl,
  subscribePosts,
  subscribeReplies,
  TOPIC_MAP,
  type VoteValue,
} from '../lib/community';
import type {User, UserProfile} from '../lib/firebase';
import {cleanAssistantOutput} from '../lib/groqHelpers';
import {getPhaseMood} from '../lib/phaseTheme';
import {formatAuthError, ProviderButton} from './AuthButtons';
import {Mascot} from './doodles';
import {MarkdownText} from './MarkdownText';
import {FadeIn, Pop} from './motion';
import {CardSkeleton, RowSkeleton, TextSkeleton} from './skeleton';
import {LiveSticker, WithSticker} from './stickers';
import {BText, Button, C, Chip, Sketch, Tabs} from './theme';

const MAX_POST_LEN = 500;
const MAX_REPLY_LEN = 300;

function verdictStyle(verdict?: string): {bg: string; ink: string; border: string} {
  const v = (verdict || '').toLowerCase();
  if (v.includes('terdukung') || v.includes('fakta')) {
    return {bg: C.mint, ink: C.leaf, border: `color-mix(in srgb, ${C.leaf} 35%, transparent)`};
  }
  if (v.includes('mitos') || v.includes('kurang tepat') || v.includes('keliru')) {
    return {bg: C.blush, ink: C.danger, border: `color-mix(in srgb, ${C.danger} 28%, transparent)`};
  }
  if (v.includes('konteks')) {
    return {bg: C.sun, ink: C.amberInk, border: `color-mix(in srgb, ${C.amberInk} 27%, transparent)`};
  }
  return {bg: C.muted, ink: C.ink, border: C.line};
}

const Avatar = React.memo(function Avatar({
  name,
  photoURL,
  anonymous,
  sticker,
  size = 38,
}: {
  name: string;
  photoURL?: string;
  sticker?: string;
  anonymous?: boolean;
  size?: number;
}) {
  const safeUrl = anonymous ? '' : sanitizeAvatarUrl(photoURL);
  const initial = anonymous ? '?' : (name.trim() || 'T').slice(0, 1).toUpperCase();
  const bg = C.muted;
  const fg = anonymous ? C.soft : C.ink;

  return (
    <WithSticker id={anonymous ? undefined : sticker} size={Math.round(size * 0.55)}>
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        flexShrink: 0,
        overflow: 'hidden',
        backgroundColor: bg,
        border: `2px solid ${C.card}`,
        boxShadow: `0 0 0 1.5px ${C.line}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {safeUrl ? (
        <img
          src={safeUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          style={{width: '100%', height: '100%', objectFit: 'cover'}}
        />
      ) : anonymous ? (
        <EyeOff size={Math.round(size * 0.44)} color={fg} strokeWidth={2.2} />
      ) : (
        <BText title size={Math.round(size * 0.56)} color={fg}>
          {initial}
        </BText>
      )}
    </div>
    </WithSticker>
  );
});

const ThreadReplies = React.memo(function ThreadReplies({
  post,
  user,
  authorName,
  mySticker,
  onRequireAuth,
  onToast,
  onRepliesLoaded,
}: {
  post: CommunityPost;
  user: User | null;
  authorName: string;
  mySticker?: string;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
  onRepliesLoaded?: (postId: string, replies: CommunityReply[]) => void;
}) {
  const [replies, setReplies] = useState<CommunityReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [anon, setAnon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    const unsub = subscribeReplies(
      post.id,
      (list) => {
        setReplies(list);
        setLoading(false);
        onRepliesLoaded?.(post.id, list);
      },
      () => {
        setError('Balasan gagal dimuat. Coba lagi sebentar.');
        setLoading(false);
      },
    );
    return () => unsub();
  }, [post.id, onRepliesLoaded]);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    const text = draft.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    try {
      await createReply(post.id, {
        authorId: user.uid,
        authorName,
        authorPhoto: user.photoURL || undefined,
        authorSticker: mySticker,
        content: text,
        anonymous: anon,
      });
      setDraft('');
      onToast('Balasan terkirim.');
    } catch {
      onToast('Gagal mengirim balasan. Pastikan akun sudah terverifikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    try {
      await deleteReply(post.id, replyId);
      setConfirmDeleteId(null);
      onToast('Balasan dihapus.');
    } catch {
      onToast('Gagal menghapus balasan.');
    }
  };

  return (
    <div
      style={{
        marginTop: 12,
        paddingTop: 12,
        borderTop: `1px solid ${C.line}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {loading && <RowSkeleton count={Math.min(3, Math.max(1, post.replyCount))} label="Memuat balasan" />}
      {error && (
        <BText variant="footnote" color={C.danger}>
          {error}
        </BText>
      )}
      {!loading && !error && replies.length === 0 && (
        <BText variant="footnote" color={C.soft}>
          Belum ada balasan. Jadi yang pertama menyapa!
        </BText>
      )}

      {replies.map((reply) => {
        const canDelete =
          !!user && (user.uid === reply.authorId || user.uid === post.authorId);
        return (
          <div key={reply.id} style={{display: 'flex', gap: 12, alignItems: 'flex-start'}}>
            <Avatar
              name={reply.authorName}
              photoURL={reply.authorPhoto}
              sticker={reply.authorId === user?.uid ? mySticker : reply.authorSticker}
              anonymous={reply.anonymous}
              size={30}
            />
            <div
              style={{
                flex: 1,
                minWidth: 0,
                backgroundColor: C.muted,
                border: `1px solid ${C.line}`,
                borderRadius: 16,
                padding: '12px 12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flexWrap: 'wrap'}}>
                  <BText
                    variant="footnote"
                    weight={700}
                    style={{overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}
                  >
                    {reply.authorName}
                  </BText>
                  <BText variant="caption1" color={C.soft}>
                    · {formatRelativeTime(reply.createdAtMs)}
                  </BText>
                </div>

                {canDelete &&
                  (confirmDeleteId === reply.id ? (
                    <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
                      <button
                        type="button"
                        onClick={() => void handleDeleteReply(reply.id)}
                        className="bk-press"
                        style={{
                          minHeight: 28,
                          border: 'none',
                          borderRadius: 8,
                          background: C.berry,
                          color: C.onBerry,
                          padding: '4px 12px',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="bk-press"
                        style={{
                          minHeight: 28,
                          border: `1px solid ${C.line}`,
                          borderRadius: 8,
                          background: C.card,
                          color: C.soft,
                          padding: '4px 8px',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label="Hapus balasan"
                      onClick={() => setConfirmDeleteId(reply.id)}
                      className="bk-press"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: 4,
                        color: C.soft,
                        display: 'inline-flex',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  ))}
              </div>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: 14.5,
                  lineHeight: 1.48,
                  color: C.ink,
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                }}
              >
                {reply.content}
              </p>
            </div>
          </div>
        );
      })}

      {/* Inline reply composer */}
      <form
        onSubmit={(e) => void handleReplySubmit(e)}
        style={{display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4}}
      >
        <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>
          <input
            type="text"
            value={draft}
            maxLength={MAX_REPLY_LEN}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              user ? `Balas ke ${post.authorName}…` : 'Masuk dulu untuk ikut membalas…'
            }
            aria-label={`Tulis balasan ke ${post.authorName}`}
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 40,
              padding: '8px 12px',
              borderRadius: 12,
              backgroundColor: C.muted,
              border: `1px solid ${C.line}`,
              fontSize: 14,
              color: C.ink,
            }}
          />
          <button
            type="submit"
            disabled={submitting || (!!user && !draft.trim())}
            aria-label="Kirim balasan"
            className="bk-press"
            style={{
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: 12,
              border: 'none',
              backgroundColor: C.berry,
              color: C.onBerry,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 16px -10px rgba(36, 28, 64, 0.2)',
            }}
          >
            <Send size={15} />
          </button>
        </div>

        {user && (
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            <button
              type="button"
              onClick={() => setAnon((v) => !v)}
              className="bk-press"
              style={{
                minHeight: 32,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: anon ? C.muted : 'transparent',
                border: `1px solid ${anon ? C.ink : C.line}`,
                borderRadius: 12,
                padding: '4px 12px',
                fontSize: 12,
                fontWeight: 600,
                color: anon ? C.ink : C.soft,
              }}
            >
              <EyeOff size={13} />
              {anon ? 'Balas sebagai Anonim' : 'Balas anonim'}
            </button>
            <BText variant="caption1" color={C.soft} tabular>
              {draft.length}/{MAX_REPLY_LEN}
            </BText>
          </div>
        )}
      </form>
    </div>
  );
});

const PostCard = React.memo(function PostCard({
  post,
  userVote,
  reported,
  expanded,
  user,
  authorName,
  mySticker,
  onVote,
  onReport,
  onToggleReplies,
  onDeletePost,
  onCopyPost,
  onPreviewImage,
  onRequireAuth,
  onToast,
  onAiUsed,
  copiedId,
}: {
  post: CommunityPost;
  userVote: VoteValue;
  reported: boolean;
  expanded: boolean;
  user: User | null;
  authorName: string;
  mySticker?: string;
  onVote: (post: CommunityPost, target: 1 | -1) => void;
  onReport: (postId: string, reason: ReportReason, note: string) => Promise<void>;
  onToggleReplies: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onCopyPost: (post: CommunityPost) => void;
  onPreviewImage: (src: string) => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
  onAiUsed?: () => void;
  copiedId: string | null;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [revealFlagged, setRevealFlagged] = useState(false);

  // Report drawer state
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('hoaks');
  const [reportNote, setReportNote] = useState('');
  const [reporting, setReporting] = useState(false);

  // AI Fact-Check & Ask drawer state
  const [showAI, setShowAI] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiResult, setAiResult] = useState<CommunityAIResponse | null>(null);
  const cachedRepliesRef = useRef<CommunityReply[] | null>(null);

  const topicMeta = TOPIC_MAP[post.topic] || TOPIC_MAP.umum;
  const isOwner = !!user && user.uid === post.authorId;
  const copied = copiedId === post.id;
  const netScore = post.upCount - post.downCount;
  const isHiddenByReports = post.reportCount >= 3 && !revealFlagged;

  const handleRepliesLoaded = useCallback((_pid: string, list: CommunityReply[]) => {
    cachedRepliesRef.current = list;
  }, []);

  const runAI = async (mode: 'fact_check' | 'ask', customQ?: string) => {
    if (aiLoading) return;
    if (mode === 'ask' && !(customQ ?? aiQuestion).trim()) return;
    setShowAI(true);
    setAiLoading(true);
    setAiError('');
    try {
      let threadReplies = cachedRepliesRef.current;
      if (!threadReplies && post.replyCount > 0) {
        threadReplies = await fetchRepliesOnce(post.id).catch(() => []);
        cachedRepliesRef.current = threadReplies;
      }
      const res = await askCommunityAI({
        mode,
        postContent: post.content,
        topic: post.topic,
        authorName: post.authorName,
        replies: (threadReplies || []).slice(0, 10).map((r) => ({
          authorName: r.authorName,
          content: r.content,
        })),
        ...(post.imageData ? {imageData: post.imageData} : {}),
        ...(mode === 'ask' ? {question: (customQ ?? aiQuestion).trim()} : {}),
      });
      setAiResult(res);
      onAiUsed?.();
      if (mode === 'ask') setAiQuestion('');
    } catch (err: any) {
      setAiError(err?.message || 'AI belum bisa merespons saat ini.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (reporting || reported) return;
    setReporting(true);
    try {
      await onReport(post.id, reportReason, reportNote);
      setShowReport(false);
      setReportNote('');
    } finally {
      setReporting(false);
    }
  };

  const vStyle = verdictStyle(aiResult?.verdict);

  return (
    <article className="bk-cv-auto">
      <Sketch pad={20} lift={1}>
        <div style={{display: 'flex', gap: 12, alignItems: 'stretch'}}>
          {/* Left avatar + Threads connector rail */}
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 42}}>
            <Avatar
              name={post.authorName}
              photoURL={post.authorPhoto}
              sticker={post.authorId === user?.uid ? mySticker : post.authorSticker}
              anonymous={post.anonymous}
              size={40}
            />
            {(expanded || showAI || post.replyCount > 0) && (
              <div
                aria-hidden="true"
                style={{
                  width: 2,
                  flex: 1,
                  minHeight: expanded || showAI ? 18 : 10,
                  marginTop: 8,
                  borderRadius: 99,
                  backgroundColor: expanded || showAI ? C.stroke : C.line,
                  opacity: expanded || showAI ? 0.9 : 0.7,
                }}
              />
            )}
          </div>

          {/* Right thread body */}
          <div style={{flex: 1, minWidth: 0}}>
            {/* Author + metadata header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flexWrap: 'wrap'}}>
                <BText variant="subheadline" weight={700} color={C.ink}>
                  {post.authorName}
                </BText>
                {post.anonymous && (
                  <span
                    style={{
                      color: C.soft,
                      fontSize: 12,
                      fontWeight: 500,
                    }}
                  >
                    · Anonim
                  </span>
                )}
                <BText variant="caption1" color={C.soft}>
                  · {formatRelativeTime(post.createdAtMs)}
                </BText>
              </div>

              <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                <span
                  style={{
                    color: C.soft,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  #{topicMeta.label}
                </span>

                {isOwner &&
                  (confirmDelete ? (
                    <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        className="bk-press"
                        style={{
                          minHeight: 28,
                          border: 'none',
                          borderRadius: 8,
                          background: C.ink,
                          color: C.paper,
                          padding: '4px 12px',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="bk-press"
                        style={{
                          minHeight: 28,
                          border: `1px solid ${C.line}`,
                          borderRadius: 8,
                          background: C.card,
                          color: C.soft,
                          padding: '4px 8px',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label="Hapus postingan"
                      onClick={() => setConfirmDelete(true)}
                      className="bk-press"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: 4,
                        color: C.soft,
                        display: 'inline-flex',
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  ))}
              </div>
            </div>

            {/* Body or collapsed moderation notice */}
            {isHiddenByReports ? (
              <div
                style={{
                  margin: '8px 0 12px',
                  padding: '12px 12px',
                  borderRadius: 16,
                  backgroundColor: C.sun,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                  <ShieldAlert size={16} color={C.amberInk} />
                  <BText variant="footnote" color={C.amberInk}>
                    Utas ini mendapat {post.reportCount} laporan komunitas.
                  </BText>
                </div>
                <button
                  type="button"
                  onClick={() => setRevealFlagged(true)}
                  className="bk-press"
                  style={{
                    minHeight: 32,
                    border: `1px solid color-mix(in srgb, ${C.amberInk} 27%, transparent)`,
                    borderRadius: 12,
                    background: C.card,
                    color: C.amberInk,
                    padding: '4px 12px',
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  Lihat isi
                </button>
              </div>
            ) : (
              <>
                <p
                  style={{
                    margin: '6px 0 12px',
                    fontSize: 15,
                    lineHeight: 1.52,
                    color: C.ink,
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {post.content}
                </p>

                {post.imageData && (
                  <button
                    type="button"
                    aria-label="Perbesar gambar utas"
                    onClick={() => onPreviewImage(post.imageData!)}
                    className="bk-press"
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: 0,
                      marginBottom: 12,
                      borderRadius: 16,
                      overflow: 'hidden',
                      border: `1px solid ${C.line}`,
                      backgroundColor: C.muted,
                      textAlign: 'left',
                    }}
                  >
                    <img
                      src={post.imageData}
                      alt="Lampiran utas komunitas"
                      loading="lazy"
                      style={{
                        display: 'block',
                        width: '100%',
                        maxHeight: 340,
                        objectFit: 'cover',
                      }}
                    />
                  </button>
                )}
              </>
            )}

            {/* Enhanced Threads/Twitter Action Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginTop: 6,
                flexWrap: 'wrap',
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
                {/* Up / Down Vote Control */}
                <div
                  style={{
                    minHeight: 36,
                    display: 'inline-flex',
                    alignItems: 'center',
                    borderRadius: 12,
                    backgroundColor:
                      userVote === 1 ? C.mint : userVote === -1 ? C.blush : C.muted,
                    border: `1px solid ${
                      userVote === 1
                        ? `color-mix(in srgb, ${C.leaf} 35%, transparent)`
                        : userVote === -1
                          ? `color-mix(in srgb, ${C.berry} 35%, transparent)`
                          : C.line
                    }`,
                    padding: '2px 6px',
                    gap: 4,
                  }}
                >
                  <button
                    type="button"
                    aria-label={`Dukung naik (${post.upCount})`}
                    aria-pressed={userVote === 1}
                    onClick={() => onVote(post, 1)}
                    className="bk-press"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      border: 'none',
                      background: 'transparent',
                      padding: '4px 6px',
                      color: userVote === 1 ? C.leaf : C.soft,
                    }}
                  >
                    <Pop on={userVote === 1}>
                      <ArrowBigUp
                        size={17}
                        fill={userVote === 1 ? C.leaf : 'none'}
                        color={userVote === 1 ? C.leaf : C.soft}
                        strokeWidth={2.2}
                      />
                    </Pop>
                    <BText variant="footnote" tabular weight={700} color={userVote === 1 ? C.leaf : C.ink}>
                      {post.upCount}
                    </BText>
                  </button>

                  <span
                    aria-hidden="true"
                    style={{width: 1, height: 14, backgroundColor: C.line}}
                  />

                  <BText
                    variant="caption1"
                    tabular
                    weight={700}
                    color={netScore > 0 ? C.leaf : netScore < 0 ? C.danger : C.soft}
                    style={{padding: '0 4px'}}
                  >
                    {netScore > 0 ? `+${netScore}` : netScore}
                  </BText>

                  <span
                    aria-hidden="true"
                    style={{width: 1, height: 14, backgroundColor: C.line}}
                  />

                  <button
                    type="button"
                    aria-label={`Dukung turun (${post.downCount})`}
                    aria-pressed={userVote === -1}
                    onClick={() => onVote(post, -1)}
                    className="bk-press"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      border: 'none',
                      background: 'transparent',
                      padding: '4px 6px',
                      color: userVote === -1 ? C.ink : C.soft,
                    }}
                  >
                    <ArrowBigDown
                      size={16}
                      fill={userVote === -1 ? C.ink : 'none'}
                      color={userVote === -1 ? C.ink : C.soft}
                      strokeWidth={2.2}
                    />
                    {post.downCount > 0 && (
                      <BText variant="caption1" tabular color={userVote === -1 ? C.ink : C.soft}>
                        {post.downCount}
                      </BText>
                    )}
                  </button>
                </div>

                {/* Reply button */}
                <button
                  type="button"
                  aria-label="Lihat dan tulis balasan"
                  aria-expanded={expanded}
                  onClick={() => onToggleReplies(post.id)}
                  className="bk-press"
                  style={{
                    minHeight: 32,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: expanded ? C.muted : 'transparent',
                    border: expanded ? `1px solid ${C.stroke}` : '1px solid transparent',
                    borderRadius: 12,
                    padding: '4px 8px',
                    color: expanded ? C.ink : C.soft,
                  }}
                >
                  <MessageCircle
                    size={15}
                    fill={expanded ? C.muted : 'none'}
                    color={expanded ? C.ink : C.soft}
                    strokeWidth={2.1}
                  />
                  <BText variant="caption1" tabular weight={600} color={expanded ? C.ink : C.soft}>
                    {post.replyCount}
                  </BText>
                </button>

                {/* AI Fact-Check / Ask AI button */}
                <button
                  type="button"
                  aria-expanded={showAI}
                  aria-label="Cek kebenaran atau tanya AI tentang utas ini"
                  onClick={() => {
                    const next = !showAI;
                    setShowAI(next);
                    if (next && !aiResult && !aiLoading) {
                      void runAI('fact_check');
                    }
                  }}
                  className="bk-press"
                  style={{
                    minHeight: 34,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    borderRadius: 12,
                    border: `1px solid ${showAI || aiResult ? C.ink : C.line}`,
                    backgroundColor: showAI || aiResult ? C.muted : 'transparent',
                    padding: '4px 12px',
                    color: C.ink,
                  }}
                >
                  <ScanSearch size={14} color={showAI || aiResult ? C.ink : C.soft} />
                  <BText variant="caption1" weight={600} color={C.ink}>
                    Cek AI
                  </BText>
                </button>
              </div>

              {/* Copy & Report buttons */}
              <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
                <button
                  type="button"
                  aria-label="Salin isi postingan"
                  onClick={() => onCopyPost(post)}
                  className="bk-press"
                  style={{
                    minHeight: 36,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'transparent',
                    border: 'none',
                    borderRadius: 12,
                    padding: '4px 8px',
                    color: copied ? C.leaf : C.soft,
                  }}
                >
                  {copied ? <Check size={15} color={C.leaf} /> : <Share2 size={15} />}
                  {copied && (
                    <BText variant="caption1" weight={600} color={C.leaf}>
                      Tersalin
                    </BText>
                  )}
                </button>

                {!isOwner && (
                  <button
                    type="button"
                    aria-label={reported ? 'Utas sudah dilaporkan' : 'Laporkan utas'}
                    aria-expanded={showReport}
                    onClick={() => {
                      if (!user) {
                        onRequireAuth();
                        return;
                      }
                      if (reported) {
                        onToast('Kamu sudah melaporkan utas ini.');
                        return;
                      }
                      setShowReport((v) => !v);
                    }}
                    className="bk-press"
                    style={{
                      minHeight: 36,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: reported || showReport ? C.muted : 'transparent',
                      border: reported || showReport ? `1px solid ${C.line}` : '1px solid transparent',
                      borderRadius: 12,
                      padding: '4px 8px',
                      color: reported || showReport ? C.ink : C.soft,
                    }}
                  >
                    <Flag size={14} color={reported || showReport ? C.ink : C.soft} />
                    {reported && (
                      <BText variant="caption1" weight={600} color={C.ink}>
                        Dilaporkan
                      </BText>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Inline Report Drawer */}
            {showReport && !reported && (
              <form
                onSubmit={(e) => void handleReportSubmit(e)}
                style={{
                  marginTop: 12,
                  padding: '12px 12px',
                  borderRadius: 16,
                  backgroundColor: C.muted,
                  border: `1px solid ${C.line}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                  <BText variant="footnote" weight={700} color={C.ink}>
                    Laporkan utas ini
                  </BText>
                  <button
                    type="button"
                    aria-label="Tutup form laporan"
                    onClick={() => setShowReport(false)}
                    style={{border: 'none', background: 'transparent', padding: 4, color: C.soft}}
                  >
                    <X size={16} />
                  </button>
                </div>
                <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>
                  {REPORT_REASONS.map((r) => {
                    const active = reportReason === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setReportReason(r.id)}
                        className="bk-press"
                        style={{
                          minHeight: 30,
                          borderRadius: 8,
                          border: `1px solid ${active ? C.ink : C.line}`,
                          backgroundColor: active ? C.ink : C.card,
                          color: active ? C.paper : C.ink,
                          padding: '4px 12px',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                </div>
                <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>
                  <input
                    type="text"
                    value={reportNote}
                    maxLength={200}
                    onChange={(e) => setReportNote(e.target.value)}
                    placeholder="Catatan singkat (opsional)…"
                    aria-label="Catatan laporan"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      minHeight: 40,
                      padding: '8px 12px',
                      borderRadius: 12,
                      border: `1px solid ${C.line}`,
                      backgroundColor: C.card,
                      fontSize: 13.5,
                      color: C.ink,
                    }}
                  />
                  <Button
                    type="submit"
                    label={reporting ? 'Mengirim…' : 'Kirim'}
                    size="sm"
                    fill={C.ink}
                    color={C.paper}
                    disabled={reporting}
                  />
                </div>
              </form>
            )}

            {/* Inline AI Fact-Check & Thread Q&A Panel */}
            {showAI && (
              <div
                style={{
                  marginTop: 12,
                  padding: '12px 12px',
                  borderRadius: 16,
                  backgroundColor: C.muted,
                  border: `1px solid ${C.line}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                    <Globe size={15} color={C.soft} />
                    <BText variant="footnote" weight={700} color={C.ink}>
                      Asisten Fakta Tide · Pencarian Web
                    </BText>
                  </div>
                  <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={() => void runAI('fact_check')}
                      className="bk-press"
                      style={{
                        minHeight: 32,
                        borderRadius: 8,
                        border: `1px solid ${C.line}`,
                        backgroundColor: C.card,
                        color: C.ink,
                        padding: '4px 12px',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      Cek kebenaran
                    </button>
                    <button
                      type="button"
                      aria-label="Tutup panel AI"
                      onClick={() => setShowAI(false)}
                      style={{border: 'none', background: 'transparent', padding: 4, color: C.soft}}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {aiLoading ? (
                  <TextSkeleton label="Menelusuri sumber web & membaca utas" />
                ) : aiError ? (
                  <BText variant="footnote" color={C.danger}>
                    {aiError}
                  </BText>
                ) : aiResult ? (
                  <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                    {aiResult.verdict && (
                      <div>
                        <span
                          style={{
                            display: 'inline-block',
                            backgroundColor: vStyle.bg,
                            color: vStyle.ink,
                            border: `1px solid ${vStyle.border}`,
                            borderRadius: 8,
                            padding: '4px 12px',
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {aiResult.verdict}
                        </span>
                      </div>
                    )}
                    <MarkdownText
                      text={cleanAssistantOutput(aiResult.answer) || aiResult.answer}
                      color={C.ink}
                      fontSize={14}
                      lineHeight={1.55}
                      compact
                    />
                    {aiResult.sources.length > 0 && (
                      <div style={{display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 2}}>
                        {aiResult.sources.map((src) => (
                          <a
                            key={src.url}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              minHeight: 28,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              maxWidth: '100%',
                              borderRadius: 8,
                              backgroundColor: C.card,
                              border: `1px solid ${C.line}`,
                              padding: '4px 8px',
                              fontSize: 11.5,
                              fontWeight: 600,
                              color: C.ink,
                              textDecoration: 'none',
                            }}
                          >
                            <ExternalLink size={12} style={{flexShrink: 0}} />
                            <span
                              style={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: 200,
                              }}
                            >
                              {src.title}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}

                {/* Free-form Ask AI about this thread */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runAI('ask');
                  }}
                  style={{display: 'flex', gap: 8, alignItems: 'center'}}
                >
                  <input
                    type="text"
                    value={aiQuestion}
                    maxLength={250}
                    onChange={(e) => setAiQuestion(e.target.value)}
                    placeholder="Tanya AI tentang utas atau foto ini…"
                    aria-label="Tanya AI tentang utas ini"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      minHeight: 40,
                      padding: '8px 12px',
                      borderRadius: 12,
                      backgroundColor: C.card,
                      border: `1px solid ${C.line}`,
                      fontSize: 13.5,
                      color: C.ink,
                    }}
                  />
                  <button
                    type="submit"
                    disabled={aiLoading || !aiQuestion.trim()}
                    className="bk-press"
                    style={{
                      minHeight: 40,
                      borderRadius: 12,
                      border: 'none',
                      backgroundColor: C.violet,
                      color: C.onBerry,
                      padding: '8px 16px',
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    Tanya
                  </button>
                </form>
              </div>
            )}

            {expanded && (
              <ThreadReplies
                post={post}
                user={user}
                authorName={authorName}
                mySticker={mySticker}
                onRequireAuth={onRequireAuth}
                onToast={onToast}
                onRepliesLoaded={handleRepliesLoaded}
              />
            )}
          </div>
        </div>
      </Sketch>
    </article>
  );
});

export const Community = React.memo(function Community({
  user,
  profile,
  displayName,
  phase = 'empty',
  onGoogleSignIn,
  onAppleSignIn,
  onPostCreated,
  onAiUsed,
}: {
  user: User | null;
  profile: UserProfile;
  displayName: string;
  phase?: string;
  onGoogleSignIn: () => Promise<void>;
  onAppleSignIn: () => Promise<void>;
  onPostCreated?: () => void;
  onAiUsed?: () => void;
}) {
  const phaseMood = useMemo(() => getPhaseMood(phase), [phase]);
  const [factOpen, setFactOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [userVotes, setUserVotes] = useState<Map<string, 1 | -1>>(() => new Map());
  const [reportedIds, setReportedIds] = useState<Set<string>>(() => new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const [sortMode, setSortMode] = useState<'terbaru' | 'teratas' | 'populer'>('terbaru');
  const [topicFilter, setTopicFilter] = useState<'semua' | CommunityTopic>('semua');
  const [queryText, setQueryText] = useState('');

  // Composer state (no mood selector per user request; supports image upload)
  const [draft, setDraft] = useState('');
  const [composerTopic, setComposerTopic] = useState<CommunityTopic>('cerita');
  const [imageData, setImageData] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [posting, setPosting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [showAuthCard, setShowAuthCard] = useState(false);
  const [authBusy, setAuthBusy] = useState<'google' | 'apple' | null>(null);
  const [authMsg, setAuthMsg] = useState('');
  const [toast, setToast] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const fetchedMetaIdsRef = useRef<Set<string>>(new Set());
  const activeUidRef = useRef<string | null>(user?.uid ?? null);
  activeUidRef.current = user?.uid ?? null;
  const votingIdsRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!lightboxImage && !showAuthCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxImage(null);
        setShowAuthCard(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImage, showAuthCard]);

  // Real-time feed subscription
  useEffect(() => {
    setLoading(true);
    setLoadError('');
    const unsub = subscribePosts(
      (list) => {
        setPosts(list);
        setLoading(false);
        if (activeUidRef.current && list.some((p) => p.authorId === activeUidRef.current)) {
          onPostCreated?.();
        }
      },
      () => {
        setLoadError('Utas komunitas belum bisa dimuat saat ini. Periksa koneksimu lalu muat ulang.');
        setLoading(false);
      },
      45,
    );
    return () => unsub();
  }, [onPostCreated]);

  // Reset cached votes/reports when user changes
  useEffect(() => {
    fetchedMetaIdsRef.current = new Set();
    setUserVotes(new Map());
    setReportedIds(new Set());
    if (user) setShowAuthCard(false);
  }, [user?.uid]);

  // Fetch user's vote and report status only for newly seen posts
  useEffect(() => {
    if (!user || !posts.length) return;
    const uid = user.uid;
    const unseen = posts
      .map((p) => p.id)
      .filter((id) => !fetchedMetaIdsRef.current.has(id));
    if (!unseen.length) return;
    unseen.forEach((id) => fetchedMetaIdsRef.current.add(id));

    void fetchUserVotes(unseen, uid).then((found) => {
      if (activeUidRef.current !== uid || !found.size) return;
      setUserVotes((prev) => {
        const next = new Map(prev);
        found.forEach((val, id) => next.set(id, val));
        return next;
      });
    });

    void fetchUserReportedPostIds(unseen, uid).then((found) => {
      if (activeUidRef.current !== uid || !found.size) return;
      setReportedIds((prev) => {
        const next = new Set(prev);
        found.forEach((id) => next.add(id));
        return next;
      });
    });
  }, [user, posts]);

  const handleSignIn = async (kind: 'google' | 'apple') => {
    setAuthBusy(kind);
    setAuthMsg('');
    try {
      if (kind === 'google') await onGoogleSignIn();
      else await onAppleSignIn();
      setShowAuthCard(false);
      showToast('Berhasil masuk! Sekarang kamu bisa berbagi cerita.');
    } catch (err) {
      setAuthMsg(formatAuthError(err, kind));
    } finally {
      setAuthBusy(null);
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImageBusy(true);
    try {
      const compressed = await compressImageFile(file);
      setImageData(compressed);
    } catch (err: any) {
      showToast(err?.message || 'Gambar gagal diproses.');
    } finally {
      setImageBusy(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setShowAuthCard(true);
      return;
    }
    const text = draft.trim();
    if (!text || posting) return;
    setPosting(true);
    try {
      await createPost({
        authorId: user.uid,
        authorName: displayName || user.displayName || 'Sahabat Tide',
        authorPhoto:
          profile.photoURL && !profile.photoURL.startsWith('data:')
            ? profile.photoURL
            : user.photoURL || undefined,
        authorSticker: profile.favoriteSticker,
        content: text,
        topic: composerTopic,
        ...(imageData ? {imageData} : {}),
        anonymous,
      });
      setDraft('');
      setImageData('');
      onPostCreated?.();
      showToast('Utas berhasil dibagikan ke komunitas!');
    } catch {
      showToast('Gagal menerbitkan utas. Pastikan akun sudah terverifikasi.');
    } finally {
      setPosting(false);
    }
  };

  const handleVote = useCallback(
    async (post: CommunityPost, target: 1 | -1) => {
      if (!user) {
        setShowAuthCard(true);
        return;
      }
      if (votingIdsRef.current.has(post.id)) return;
      votingIdsRef.current.add(post.id);

      const prevVote: VoteValue = userVotes.get(post.id) ?? 0;
      const nextVote: VoteValue = prevVote === target ? 0 : target;
      const upDelta = (nextVote === 1 ? 1 : 0) - (prevVote === 1 ? 1 : 0);
      const downDelta = (nextVote === -1 ? 1 : 0) - (prevVote === -1 ? 1 : 0);

      // Optimistic update
      setUserVotes((prev) => {
        const next = new Map(prev);
        if (nextVote === 0) next.delete(post.id);
        else next.set(post.id, nextVote);
        return next;
      });
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? {
                ...item,
                upCount: Math.max(0, item.upCount + upDelta),
                downCount: Math.max(0, item.downCount + downDelta),
              }
            : item,
        ),
      );

      try {
        await castPostVote(post.id, user.uid, prevVote, nextVote);
      } catch {
        // Roll back
        setUserVotes((prev) => {
          const next = new Map(prev);
          if (prevVote === 0) next.delete(post.id);
          else next.set(post.id, prevVote);
          return next;
        });
        setPosts((prev) =>
          prev.map((item) =>
            item.id === post.id
              ? {
                  ...item,
                  upCount: Math.max(0, item.upCount - upDelta),
                  downCount: Math.max(0, item.downCount - downDelta),
                }
              : item,
          ),
        );
        showToast('Gagal menyimpan suara. Coba lagi.');
      } finally {
        votingIdsRef.current.delete(post.id);
      }
    },
    [user, userVotes, showToast],
  );

  const handleReport = useCallback(
    async (postId: string, reason: ReportReason, note: string) => {
      if (!user) {
        setShowAuthCard(true);
        return;
      }
      try {
        await reportPost(postId, user.uid, reason, note);
        setReportedIds((prev) => new Set(prev).add(postId));
        setPosts((prev) =>
          prev.map((item) =>
            item.id === postId ? {...item, reportCount: item.reportCount + 1} : item,
          ),
        );
        showToast('Laporan diterima. Terima kasih sudah menjaga ruang aman Tide.');
      } catch {
        showToast('Gagal mengirim laporan. Coba lagi sebentar.');
      }
    },
    [user, showToast],
  );

  const handleToggleReplies = useCallback((postId: string) => {
    setExpandedId((prev) => (prev === postId ? null : postId));
  }, []);

  const handleDeletePost = useCallback(
    async (postId: string) => {
      try {
        await deletePost(postId);
        if (expandedId === postId) setExpandedId(null);
        showToast('Utas berhasil dihapus.');
      } catch {
        showToast('Gagal menghapus utas.');
      }
    },
    [expandedId, showToast],
  );

  const handleCopyPost = useCallback(
    async (post: CommunityPost) => {
      const snippet = `"${post.content}" — ${post.authorName} di Tide`;
      try {
        await navigator.clipboard.writeText(snippet);
        setCopiedId(post.id);
        window.setTimeout(() => setCopiedId((prev) => (prev === post.id ? null : prev)), 2000);
      } catch {
        showToast('Tidak bisa menyalin otomatis.');
      }
    },
    [showToast],
  );

  const handleRequireAuth = useCallback(() => setShowAuthCard(true), []);

  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    posts.forEach((p) => {
      counts[p.topic] = (counts[p.topic] || 0) + 1;
    });
    return counts;
  }, [posts]);

  const visiblePosts = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const filtered = posts.filter((p) => {
      if (topicFilter !== 'semua' && p.topic !== topicFilter) return false;
      if (q && !p.content.toLowerCase().includes(q) && !p.authorName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    if (sortMode === 'teratas') {
      return [...filtered].sort(
        (a, b) => b.upCount - b.downCount - (a.upCount - a.downCount) || b.createdAtMs - a.createdAtMs,
      );
    }
    if (sortMode === 'populer') {
      return [...filtered].sort(
        (a, b) =>
          b.upCount + b.replyCount * 2 - (a.upCount + a.replyCount * 2) || b.createdAtMs - a.createdAtMs,
      );
    }
    return filtered;
  }, [posts, topicFilter, queryText, sortMode]);

  const authorLabel = displayName || user?.displayName || 'Sahabat Tide';

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-6">
        {/* Main Threads Feed Column */}
        <div className="flex flex-col gap-4 md:col-span-8">
          {/* Threads-style Composer with subtle phase-reactive glow & shimmer */}
          <div style={{position: 'relative'}}>
            <div
              aria-hidden="true"
              className={`mu-hero-glow ${phaseMood.glowClass}`}
              style={{
                inset: '-16px -10px',
                opacity: 0.42,
                filter: 'blur(20px)',
              }}
            />
            <div
              style={{
                position: 'relative',
                borderRadius: 24,
                overflow: 'hidden',
                background: `linear-gradient(155deg, color-mix(in srgb, ${phaseMood.wash} 46%, ${C.card}) 0%, ${C.card} 62%)`,
                border: `1px solid color-mix(in srgb, ${phaseMood.accent} 24%, var(--c-line))`,
                boxShadow: `0 10px 26px -18px color-mix(in srgb, ${phaseMood.accent} 42%, rgba(31, 29, 26, 0.22))`,
                padding: 16,
              }}
            >
              <div
                aria-hidden="true"
                className="mu-hero-shimmer"
                style={{
                  '--mu-shimmer-accent': phaseMood.accent,
                  opacity: 0.55,
                } as React.CSSProperties}
              />
              <div style={{position: 'relative', zIndex: 1}}>
                <form onSubmit={(e) => void handlePublish(e)} className="space-y-3">
              <div style={{display: 'flex', gap: 12, alignItems: 'flex-start'}}>
                <Avatar
                  name={authorLabel}
                  photoURL={
                    profile.photoURL && !profile.photoURL.startsWith('data:')
                      ? profile.photoURL
                      : user?.photoURL || undefined
                  }
                  sticker={profile.favoriteSticker}
                  anonymous={anonymous}
                  size={40}
                />
                <div style={{flex: 1, minWidth: 0}}>
                  <textarea
                    value={draft}
                    maxLength={MAX_POST_LEN}
                    rows={2}
                    onChange={(e) => setDraft(e.target.value)}
                    onFocus={() => {
                      if (!user) setShowAuthCard(true);
                    }}
                    placeholder="Lagi mikirin apa hari ini? Cerita atau tanya ke komunitas Tide…"
                    aria-label="Tulis utas baru"
                    style={{
                      width: '100%',
                      minHeight: 68,
                      resize: 'none',
                      border: 'none',
                      outline: 'none',
                      backgroundColor: 'transparent',
                      fontSize: 15,
                      lineHeight: 1.5,
                      color: C.ink,
                      padding: '4px 0',
                    }}
                  />

                  {/* Image attachment preview */}
                  {imageData && (
                    <div
                      style={{
                        position: 'relative',
                        marginTop: 8,
                        borderRadius: 16,
                        overflow: 'hidden',
                        border: `1px solid ${C.line}`,
                        backgroundColor: C.muted,
                        maxWidth: 340,
                      }}
                    >
                      <img
                        src={imageData}
                        alt="Pratinjau gambar lampiran"
                        style={{
                          display: 'block',
                          width: '100%',
                          maxHeight: 220,
                          objectFit: 'cover',
                        }}
                      />
                      <button
                        type="button"
                        aria-label="Hapus lampiran gambar"
                        onClick={() => setImageData('')}
                        className="bk-press"
                        style={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          border: 'none',
                          backgroundColor: 'rgba(31, 29, 26, 0.78)',
                          color: C.onBerry,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Topic selectors */}
              <div className="flex flex-wrap gap-1.5 sm:pl-[52px]">
                {COMMUNITY_TOPICS.map((t) => {
                  const active = composerTopic === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setComposerTopic(t.id)}
                      className="bk-press"
                      style={{
                        minHeight: 30,
                        borderRadius: 8,
                        border: active ? `1px solid ${C.ink}` : `1px solid ${C.line}`,
                        backgroundColor: active ? C.ink : C.paper,
                        color: active ? C.paper : C.soft,
                        padding: '4px 12px',
                        fontSize: 12,
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      #{t.label}
                    </button>
                  );
                })}
              </div>

              {/* Bottom composer toolbar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingTop: 12,
                  borderTop: `1px solid ${C.line}`,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleImagePick(e)}
                    style={{display: 'none'}}
                  />
                  <button
                    type="button"
                    disabled={imageBusy}
                    onClick={() => {
                      if (!user) {
                        setShowAuthCard(true);
                        return;
                      }
                      fileInputRef.current?.click();
                    }}
                    className="bk-press"
                    style={{
                      minHeight: 36,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      borderRadius: 12,
                      border: `1px solid ${imageData ? C.leaf : C.line}`,
                      backgroundColor: imageData ? C.mint : C.muted,
                      color: imageData ? C.leaf : C.soft,
                      padding: '6px 12px',
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    <ImagePlus size={14} />
                    {imageBusy ? 'Mengompres…' : imageData ? 'Ganti foto' : 'Tambah foto'}
                  </button>

                  <button
                    type="button"
                    aria-pressed={anonymous}
                    onClick={() => setAnonymous((v) => !v)}
                    className="bk-press"
                    style={{
                      minHeight: 34,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      borderRadius: 12,
                      border: `1px solid ${anonymous ? C.ink : C.line}`,
                      backgroundColor: anonymous ? C.muted : C.paper,
                      color: anonymous ? C.ink : C.soft,
                      padding: '6px 12px',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    <EyeOff size={14} />
                    {anonymous ? 'Anonim aktif' : 'Anonim'}
                  </button>
                </div>

                <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                  <BText
                    variant="caption1"
                    tabular
                    color={draft.length > MAX_POST_LEN - 40 ? C.danger : C.soft}
                  >
                    {draft.length}/{MAX_POST_LEN}
                  </BText>
                  <Button
                    type="submit"
                    label={posting ? 'Mengirim…' : user ? 'Kirim utas' : 'Masuk & kirim'}
                    fill={C.ink}
                    color={C.paper}
                    stroke={C.ink}
                    size="sm"
                    disabled={posting || imageBusy || (!!user && !draft.trim())}
                  />
                </div>
              </div>
                </form>
              </div>
            </div>
          </div>

          {/* Sort Tabs + Search + Topic Chips */}
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="w-full sm:w-[272px] sm:shrink-0">
                <Tabs
                  label="Urutkan utas"
                  value={sortMode}
                  onChange={setSortMode}
                  items={[
                    {id: 'terbaru', label: 'Terbaru'},
                    {id: 'teratas', label: 'Teratas'},
                    {id: 'populer', label: 'Populer'},
                  ]}
                />
              </div>
              <div style={{position: 'relative', flex: 1, minWidth: 200}}>
                <Search
                  size={15}
                  color={C.soft}
                  style={{
                    position: 'absolute',
                    left: 13,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    pointerEvents: 'none',
                  }}
                />
                <input
                  type="search"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Cari cerita, topik, atau tips…"
                  aria-label="Cari postingan komunitas"
                  style={{
                    width: '100%',
                    minHeight: 42,
                    padding: '8px 12px 8px 40px',
                    borderRadius: 12,
                    border: `1px solid ${C.line}`,
                    backgroundColor: C.card,
                    fontSize: 14,
                    color: C.ink,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Chip
                label="Semua"
                on={topicFilter === 'semua'}
                fill={C.muted}
                onPress={() => setTopicFilter('semua')}
              />
              {COMMUNITY_TOPICS.map((t) => (
                <Chip
                  key={t.id}
                  label={t.label}
                  on={topicFilter === t.id}
                  fill={C.muted}
                  onPress={() => setTopicFilter(t.id)}
                />
              ))}
            </div>
          </div>

          {/* Feed List */}
          {loading ? (
            <CardSkeleton label="Memuat utas terbaru" />
          ) : loadError ? (
            <Sketch fill={C.sun} pad={20} style={{textAlign: 'center'}}>
              <BText color={C.amberInk} style={{display: 'block'}}>
                {loadError}
              </BText>
            </Sketch>
          ) : visiblePosts.length === 0 ? (
            <Sketch pad={28} style={{textAlign: 'center'}}>
              <div style={{display: 'flex', justifyContent: 'center', marginBottom: 6}}>
                <Mascot phase="komunitas" size={100} animate={false} />
              </div>
              <BText title variant="title3" weight={700} style={{display: 'block'}}>
                {posts.length === 0 ? 'Belum ada utas di sini' : 'Tidak ada utas yang cocok'}
              </BText>
              <BText variant="footnote" color={C.soft} style={{display: 'block', marginTop: 4}}>
                {posts.length === 0
                  ? 'Yuk jadi yang pertama menyapa atau berbagi tips siklus hari ini!'
                  : 'Coba pilih topik lain atau hapus kata pencarian.'}
              </BText>
            </Sketch>
          ) : (
            <div className="flex flex-col gap-3">
              {visiblePosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  userVote={userVotes.get(post.id) ?? 0}
                  reported={reportedIds.has(post.id)}
                  expanded={expandedId === post.id}
                  user={user}
                  authorName={authorLabel}
                  mySticker={profile.favoriteSticker}
                  onVote={handleVote}
                  onReport={handleReport}
                  onToggleReplies={handleToggleReplies}
                  onDeletePost={handleDeletePost}
                  onCopyPost={handleCopyPost}
                  onPreviewImage={setLightboxImage}
                  onRequireAuth={handleRequireAuth}
                  onToast={showToast}
                  onAiUsed={onAiUsed}
                  copiedId={copiedId}
                />
              ))}
            </div>
          )}
        </div>

        {/* Desktop companion rail */}
        <aside className="hidden flex-col gap-4 md:col-span-4 md:flex">
          <Sketch pad={18} lift={1}>
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                <Hash size={16} color={C.soft} />
                <BText title variant="callout" weight={700}>
                  Topik hangat
                </BText>
              </div>
              <BText variant="caption2" color={C.soft} tabular>
                {posts.length} utas
              </BText>
            </div>
            <div className="flex flex-col gap-1.5">
              {COMMUNITY_TOPICS.map((t) => {
                const count = topicCounts[t.id] || 0;
                const active = topicFilter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTopicFilter(active ? 'semua' : t.id)}
                    className="bk-press"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      minHeight: 38,
                      padding: '8px 12px',
                      borderRadius: 12,
                      border: `1px solid ${active ? C.ink : 'transparent'}`,
                      backgroundColor: active ? C.muted : 'transparent',
                      textAlign: 'left',
                    }}
                  >
                    <BText variant="footnote" weight={active ? 700 : 500} color={C.ink}>
                      #{t.label}
                    </BText>
                    <BText variant="caption1" tabular color={C.soft}>
                      {count} utas
                    </BText>
                  </button>
                );
              })}
            </div>
          </Sketch>

          <Sketch fill={C.card} pad={0} lift={1}>
            <button
              type="button"
              aria-expanded={factOpen}
              onClick={() => setFactOpen((v) => !v)}
              className="bk-press flex w-full items-center justify-between gap-3 border-none bg-transparent px-4 py-3 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Globe size={16} color={C.soft} style={{flexShrink: 0}} />
                <div className="min-w-0">
                  <BText title variant="subheadline" weight={700} color={C.ink} style={{display: 'block'}}>
                    Cek Fakta & Tanya AI
                  </BText>
                  {!factOpen && (
                    <BText variant="caption1" color={C.soft} style={{display: 'block', marginTop: 2}}>
                      Verifikasi info utas lewat web terkini
                    </BText>
                  )}
                </div>
              </div>
              <ChevronDown
                size={16}
                color={C.soft}
                style={{
                  flexShrink: 0,
                  transform: factOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 180ms ease',
                }}
              />
            </button>
            {factOpen && (
              <div className="border-t px-4 pt-3 pb-4" style={{borderColor: C.line}}>
                <BText variant="footnote" color={C.soft} style={{display: 'block', lineHeight: 1.55}}>
                  Ketuk tombol <strong style={{color: C.ink}}>Cek AI</strong> di utas mana saja untuk memeriksa kebenaran info
                  lewat pencarian web terkini atau bertanya soal isi & gambar utas.
                </BText>
              </div>
            )}
          </Sketch>

          <Sketch fill={C.card} pad={0} lift={1}>
            <button
              type="button"
              aria-expanded={safetyOpen}
              onClick={() => setSafetyOpen((v) => !v)}
              className="bk-press flex w-full items-center justify-between gap-3 border-none bg-transparent px-4 py-3 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <ShieldCheck size={16} color={C.soft} style={{flexShrink: 0}} />
                <div className="min-w-0">
                  <BText title variant="subheadline" weight={700} color={C.ink} style={{display: 'block'}}>
                    Ruang aman Tide
                  </BText>
                  {!safetyOpen && (
                    <BText variant="caption1" color={C.soft} style={{display: 'block', marginTop: 2}}>
                      Panduan singkat & mode anonim
                    </BText>
                  )}
                </div>
              </div>
              <ChevronDown
                size={16}
                color={C.soft}
                style={{
                  flexShrink: 0,
                  transform: safetyOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 180ms ease',
                }}
              />
            </button>
            {safetyOpen && (
              <div className="border-t px-4 pt-3 pb-4" style={{borderColor: C.line}}>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: 16,
                    fontSize: 13.5,
                    lineHeight: 1.55,
                    color: C.soft,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <li>Saling menghargai & gunakan bahasa yang hangat.</li>
                  <li>Aktifkan mode anonim kapan saja bila lebih nyaman.</li>
                  <li>Laporkan utas keliru atau tidak pantas dengan ikon bendera.</li>
                </ul>
                {profile.favoriteSticker && (
                  <div
                    style={{
                      marginTop: 12,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      paddingTop: 12,
                      borderTop: `1px solid ${C.line}`,
                    }}
                  >
                    <LiveSticker id={profile.favoriteSticker} size={24} />
                    <BText variant="caption1" color={C.soft}>
                      Lencana stiker favoritmu tampil saat tidak anonim.
                    </BText>
                  </div>
                )}
              </div>
            )}
          </Sketch>
        </aside>
      </div>

      {/* Sign-in modal when guest tries to interact from any scroll position */}
      {showAuthCard && !user && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Masuk untuk ikut mengobrol"
          onClick={() => setShowAuthCard(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(31, 29, 26, 0.56)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{width: '100%', maxWidth: 420}}>
            <FadeIn y={8} scale={0.97}>
              <Sketch fill={C.card} pad={16} lift={4}>
                <div style={{display: 'flex', justifyContent: 'space-between', gap: 8}}>
                  <div>
                    <BText title variant="title3" style={{display: 'block'}}>
                      Masuk untuk ikut mengobrol
                    </BText>
                    <BText variant="footnote" color={C.soft}>
                      Baca semua utas dengan bebas. Masuk dulu untuk kirim utas, foto, vote, atau membalas.
                    </BText>
                  </div>
                  <button
                    type="button"
                    aria-label="Tutup ajakan masuk"
                    onClick={() => setShowAuthCard(false)}
                    className="bk-press"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      padding: 4,
                      color: C.soft,
                      alignSelf: 'flex-start',
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <ProviderButton
                    provider="google"
                    busy={authBusy !== null}
                    label={authBusy === 'google' ? 'Menghubungkan…' : 'Masuk dengan Google'}
                    onPress={() => void handleSignIn('google')}
                  />
                  <ProviderButton
                    provider="apple"
                    busy={authBusy !== null}
                    label={authBusy === 'apple' ? 'Menghubungkan…' : 'Masuk dengan Apple'}
                    onPress={() => void handleSignIn('apple')}
                  />
                </div>
                {authMsg && (
                  <BText variant="footnote" color={C.danger} style={{display: 'block', marginTop: 8}}>
                    {authMsg}
                  </BText>
                )}
              </Sketch>
            </FadeIn>
          </div>
        </div>
      )}

      {/* Tap-to-zoom Image Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau gambar utas"
          onClick={() => setLightboxImage(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(31, 29, 26, 0.84)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <button
            type="button"
            aria-label="Tutup gambar"
            onClick={() => setLightboxImage(null)}
            className="bk-press"
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: 'none',
              backgroundColor: 'rgba(255,255,255,0.2)',
              color: C.onBerry,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={20} />
          </button>
          <img
            src={lightboxImage}
            alt="Gambar utas ukuran penuh"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '100%',
              maxHeight: '88vh',
              borderRadius: 20,
              boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
            }}
          />
        </div>
      )}

      {/* Transient feedback toast */}
      {toast && (
        <div className="fixed right-4 bottom-24 left-4 z-50 mx-auto flex max-w-sm justify-center md:right-5 md:bottom-5 md:left-auto lg:right-6 lg:bottom-6">
          <FadeIn y={8} scale={0.96}>
            <div
              role="status"
              style={{
                borderRadius: 999,
                padding: '8px 16px',
                backgroundColor: 'var(--c-card-glass)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                border: `1px solid ${C.line}`,
                boxShadow: '0 10px 28px -12px var(--c-drop-shadow)',
              }}
            >
              <BText variant="footnote" weight={600} color={C.ink} style={{display: 'block', textAlign: 'center'}}>
                {toast}
              </BText>
            </div>
          </FadeIn>
        </div>
      )}
    </div>
  );
});
