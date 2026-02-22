'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  FiSearch,
  FiMapPin,
  FiClock,
  FiHeart,
  FiUser,
  FiShare2,
  FiCopy,
  FiCheck,
  FiChevronLeft,
  FiFilter,
  FiStar,
  FiCalendar,
  FiUsers,
  FiNavigation,
} from 'react-icons/fi'
import { HiOutlineSparkles } from 'react-icons/hi2'
import { BiDrink, BiFoodMenu } from 'react-icons/bi'
import { MdOutlineExplore } from 'react-icons/md'

// ── Agent IDs ──
const DISCOVERY_AGENT_ID = '699b8e07ee4ca13638216a31'
const PLANNER_AGENT_ID = '699b8e087487a4b9395d2872'

// ── TypeScript Interfaces ──
interface Deal {
  item: string
  original_price: string
  deal_price: string
}

interface Venue {
  venue_name: string
  address: string
  distance_estimate: string
  happy_hour_start: string
  happy_hour_end: string
  deals: Deal[]
  cuisine_type: string
  vibe_tags: string[]
  is_currently_active: boolean
  description: string
}

interface DiscoveryResponse {
  venues: Venue[]
  search_summary: string
  total_results: number
}

interface SocialPlan {
  plan_title: string
  optimal_arrival_time: string
  arrival_reasoning: string
  deal_highlights: string[]
  invite_message: string
  logistics_tips: string[]
  estimated_savings: string
  group_size: number
  venue_name: string
}

interface FavoriteEntry {
  venue: Venue
  saved_date: string
}

interface HistoryEntry {
  venue_name: string
  cuisine_type: string
  date: string
}

interface ProfileSettings {
  location: string
  preferred_cuisines: string[]
  preferred_vibes: string[]
}

// ── Constants ──
const CUISINE_OPTIONS = ['Asian', 'Mexican', 'American', 'Italian', 'Seafood', 'Mediterranean']
const VIBE_OPTIONS = ['Chill', 'Lively', 'Rooftop', 'Dive Bar', 'Upscale', 'Sports Bar']
const DEAL_TYPE_OPTIONS = ['Drinks', 'Food', 'Combo']

const LS_FAVORITES = 'happyhournow_favorites'
const LS_HISTORY = 'happyhournow_history'
const LS_PROFILE = 'happyhournow_profile'

// ── Sample Data ──
const SAMPLE_VENUES: Venue[] = [
  {
    venue_name: 'The Crimson Lounge',
    address: '123 Main St, Downtown',
    distance_estimate: '0.3 miles',
    happy_hour_start: '4:00 PM',
    happy_hour_end: '7:00 PM',
    deals: [
      { item: 'House Margarita', original_price: '$14', deal_price: '$7' },
      { item: 'Loaded Nachos', original_price: '$16', deal_price: '$9' },
      { item: 'Draft Beer', original_price: '$8', deal_price: '$4' },
    ],
    cuisine_type: 'Mexican',
    vibe_tags: ['Lively', 'Rooftop'],
    is_currently_active: true,
    description: 'A vibrant rooftop bar with stunning city views and the best margaritas in town.',
  },
  {
    venue_name: 'Sakura Izakaya',
    address: '456 Oak Ave, Midtown',
    distance_estimate: '0.7 miles',
    happy_hour_start: '5:00 PM',
    happy_hour_end: '8:00 PM',
    deals: [
      { item: 'Sake Flight', original_price: '$18', deal_price: '$10' },
      { item: 'Edamame & Gyoza Combo', original_price: '$14', deal_price: '$8' },
    ],
    cuisine_type: 'Asian',
    vibe_tags: ['Chill', 'Upscale'],
    is_currently_active: true,
    description: 'Elegant Japanese gastropub with craft cocktails and authentic small plates.',
  },
  {
    venue_name: "Moretti's Tavern",
    address: '789 Elm Blvd, Old Town',
    distance_estimate: '1.2 miles',
    happy_hour_start: '3:00 PM',
    happy_hour_end: '6:00 PM',
    deals: [
      { item: 'House Wine', original_price: '$12', deal_price: '$6' },
      { item: 'Bruschetta Trio', original_price: '$15', deal_price: '$9' },
      { item: 'Pasta of the Day', original_price: '$20', deal_price: '$13' },
    ],
    cuisine_type: 'Italian',
    vibe_tags: ['Chill', 'Dive Bar'],
    is_currently_active: false,
    description: 'A cozy neighborhood Italian spot with generous portions and friendly staff.',
  },
  {
    venue_name: 'The Anchor Bar & Grill',
    address: '321 Harbor Dr, Waterfront',
    distance_estimate: '1.5 miles',
    happy_hour_start: '4:30 PM',
    happy_hour_end: '6:30 PM',
    deals: [
      { item: 'Fish Tacos', original_price: '$16', deal_price: '$10' },
      { item: 'Craft IPA Pint', original_price: '$9', deal_price: '$5' },
    ],
    cuisine_type: 'Seafood',
    vibe_tags: ['Lively', 'Sports Bar'],
    is_currently_active: true,
    description: 'Waterfront sports bar with fresh catch specials and big-screen games.',
  },
]

const SAMPLE_PLAN: SocialPlan = {
  plan_title: 'Sunset Sips at The Crimson Lounge',
  optimal_arrival_time: '5:15 PM',
  arrival_reasoning:
    'Arriving 15 minutes after happy hour starts ensures seats are still available while avoiding the initial rush. The rooftop has the best sunset views around 5:30 PM.',
  deal_highlights: [
    'Half-price margaritas ($7 instead of $14)',
    'Loaded nachos for just $9',
    '$4 draft beers - perfect for the group',
  ],
  invite_message:
    "Hey! Join us for happy hour at The Crimson Lounge this evening! Half-price margaritas and $4 drafts from 4-7 PM. Meeting at 5:15 PM on the rooftop. Who's in?",
  logistics_tips: [
    'Street parking is free after 6 PM on Oak St',
    'The rooftop fills up fast - arrive by 5:15 to grab a big table',
    'They take reservations for groups of 6+ via their website',
    'Uber/Lyft drop-off is best at the Main St entrance',
  ],
  estimated_savings: '$48 for a group of 4',
  group_size: 4,
  venue_name: 'The Crimson Lounge',
}

// ── Response Parsers ──
function parseDiscoveryResponse(result: any): DiscoveryResponse | null {
  const responseData = result?.response?.result
  if (responseData && Array.isArray(responseData?.venues)) {
    return responseData as DiscoveryResponse
  }
  const textContent = responseData?.text || result?.response?.message || ''
  if (typeof textContent === 'string' && textContent.trim()) {
    try {
      const cleaned = textContent.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
      const parsed = JSON.parse(cleaned)
      if (parsed && Array.isArray(parsed?.venues)) {
        return parsed as DiscoveryResponse
      }
    } catch {
      const jsonMatch = textContent.match(/\{[\s\S]*"venues"[\s\S]*\}/)
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0])
          if (parsed && Array.isArray(parsed?.venues)) {
            return parsed as DiscoveryResponse
          }
        } catch {}
      }
    }
  }
  if (result?.raw_response) {
    try {
      const raw =
        typeof result.raw_response === 'string'
          ? JSON.parse(result.raw_response)
          : result.raw_response
      const innerResult = raw?.response?.result || raw?.result || raw
      if (innerResult && Array.isArray(innerResult?.venues)) {
        return innerResult as DiscoveryResponse
      }
      const innerText = innerResult?.text || raw?.response?.message || ''
      if (typeof innerText === 'string') {
        const cleaned = innerText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
        const parsed = JSON.parse(cleaned)
        if (parsed && Array.isArray(parsed?.venues)) {
          return parsed as DiscoveryResponse
        }
      }
    } catch {}
  }
  return null
}

function parsePlannerResponse(result: any): SocialPlan | null {
  const responseData = result?.response?.result
  if (responseData && responseData?.plan_title) {
    return responseData as SocialPlan
  }
  const textContent = responseData?.text || result?.response?.message || ''
  if (typeof textContent === 'string' && textContent.trim()) {
    try {
      const cleaned = textContent.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
      const parsed = JSON.parse(cleaned)
      if (parsed && parsed?.plan_title) {
        return parsed as SocialPlan
      }
    } catch {}
  }
  return null
}

// ── Markdown Renderer ──
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ── Skeleton Card ──
function SkeletonCard() {
  return (
    <div className="bg-card rounded-xl p-4 animate-pulse border border-border">
      <div className="h-5 bg-muted rounded w-3/4 mb-3" />
      <div className="h-4 bg-muted rounded w-1/2 mb-2" />
      <div className="h-4 bg-muted rounded w-2/3 mb-3" />
      <div className="flex gap-2">
        <div className="h-6 bg-muted rounded-full w-16" />
        <div className="h-6 bg-muted rounded-full w-20" />
      </div>
    </div>
  )
}

// ── Spinner ──
function Spinner({ className }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className ?? 'w-4 h-4'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
      <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
    </svg>
  )
}

// ── ErrorBoundary ──
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Venue Card ──
function VenueCard({
  venue,
  onSelect,
  onFavorite,
  isFavorited,
}: {
  venue: Venue
  onSelect: () => void
  onFavorite: () => void
  isFavorited: boolean
}) {
  const bestDeal = Array.isArray(venue?.deals) && venue.deals.length > 0 ? venue.deals[0] : null

  return (
    <Card className="cursor-pointer transition-all duration-200 hover:shadow-lg hover:border-accent/40 bg-card border-border" onClick={onSelect}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-base tracking-tight text-foreground truncate">
              {venue?.venue_name ?? 'Unknown Venue'}
            </h3>
            <div className="flex items-center gap-1.5 mt-1 text-muted-foreground text-xs">
              <FiMapPin className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{venue?.address ?? ''}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 ml-2 flex-shrink-0">
            <Badge variant="secondary" className="text-xs whitespace-nowrap">
              <FiNavigation className="w-3 h-3 mr-1" />
              {venue?.distance_estimate ?? ''}
            </Badge>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onFavorite()
              }}
              className="p-1 rounded-full transition-colors hover:bg-muted"
            >
              <FiHeart className={`w-4 h-4 ${isFavorited ? 'fill-current text-accent' : 'text-muted-foreground'}`} />
            </button>
          </div>
        </div>

        {bestDeal && (
          <div className="mb-2">
            <span className="text-accent font-semibold text-sm">
              {bestDeal.deal_price} {bestDeal.item}
            </span>
            {(Array.isArray(venue?.deals) ? venue.deals.length : 0) > 1 && (
              <span className="text-muted-foreground text-xs ml-1">
                +{(Array.isArray(venue?.deals) ? venue.deals.length : 1) - 1} more deals
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 mb-3">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <FiClock className="w-3 h-3" />
            <span>
              {venue?.happy_hour_start ?? ''} - {venue?.happy_hour_end ?? ''}
            </span>
          </div>
          {venue?.is_currently_active && (
            <Badge className="bg-green-600/20 text-green-400 border-green-600/30 text-xs px-2 py-0">
              Active Now
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className="text-xs border-border text-muted-foreground">
            <BiFoodMenu className="w-3 h-3 mr-1" />
            {venue?.cuisine_type ?? ''}
          </Badge>
          {Array.isArray(venue?.vibe_tags) &&
            venue.vibe_tags.slice(0, 3).map((tag, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Venue Detail View ──
function VenueDetailView({
  venue,
  onBack,
  onCheckIn,
  onFavorite,
  isFavorited,
  sampleMode,
}: {
  venue: Venue
  onBack: () => void
  onCheckIn: () => void
  onFavorite: () => void
  isFavorited: boolean
  sampleMode: boolean
}) {
  const [groupSize, setGroupSize] = useState('4')
  const [preferredTime, setPreferredTime] = useState('6:00 PM')
  const [planLoading, setPlanLoading] = useState(false)
  const [plan, setPlan] = useState<SocialPlan | null>(null)
  const [planError, setPlanError] = useState('')
  const [copiedInvite, setCopiedInvite] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [checkedIn, setCheckedIn] = useState(false)

  const handlePlanOuting = async () => {
    if (sampleMode) {
      setPlan(SAMPLE_PLAN)
      return
    }

    setPlanLoading(true)
    setPlanError('')
    setPlan(null)
    setActiveAgentId(PLANNER_AGENT_ID)

    const dealsText = Array.isArray(venue?.deals)
      ? venue.deals.map((d) => `${d?.item ?? ''}: ${d?.original_price ?? ''} -> ${d?.deal_price ?? ''}`).join(', ')
      : 'Various deals'

    const message = `Create a group outing plan for ${venue?.venue_name ?? 'the venue'} at ${venue?.address ?? 'the location'}. Happy hour: ${venue?.happy_hour_start ?? 'TBD'}-${venue?.happy_hour_end ?? 'TBD'}. Deals: ${dealsText}. Group size: ${groupSize}. Preferred time: ${preferredTime}. Generate a fun outing plan with timing suggestions, deal highlights, a shareable invite message, logistics tips, and estimated savings.`

    try {
      const result = await callAIAgent(message, PLANNER_AGENT_ID)
      if (result?.success) {
        const parsed = parsePlannerResponse(result)
        if (parsed) {
          setPlan(parsed)
        } else {
          setPlanError('Could not parse the plan response. Please try again.')
        }
      } else {
        setPlanError(result?.error ?? 'Failed to generate plan. Please try again.')
      }
    } catch (err: any) {
      setPlanError(err?.message ?? 'Network error. Please try again.')
    } finally {
      setPlanLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleCopyInvite = async () => {
    if (plan?.invite_message) {
      const success = await copyToClipboard(plan.invite_message)
      if (success) {
        setCopiedInvite(true)
        setTimeout(() => setCopiedInvite(false), 2000)
      }
    }
  }

  const handleShare = async () => {
    if (plan?.invite_message && typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: plan?.plan_title ?? 'Happy Hour Plan',
          text: plan.invite_message,
        })
      } catch {
        handleCopyInvite()
      }
    } else {
      handleCopyInvite()
    }
  }

  const handleCheckIn = () => {
    onCheckIn()
    setCheckedIn(true)
  }

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="sm" onClick={onBack} className="p-2">
          <FiChevronLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-xl tracking-tight truncate">
            {venue?.venue_name ?? 'Venue'}
          </h2>
        </div>
        <button onClick={onFavorite} className="p-2 rounded-full transition-colors hover:bg-muted">
          <FiHeart className={`w-5 h-5 ${isFavorited ? 'fill-current text-accent' : 'text-muted-foreground'}`} />
        </button>
      </div>

      {/* Venue Info */}
      <Card className="mb-4 bg-card border-border">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FiMapPin className="w-4 h-4 flex-shrink-0" />
            <span>{venue?.address ?? ''}</span>
            <Badge variant="secondary" className="ml-auto text-xs">
              {venue?.distance_estimate ?? ''}
            </Badge>
          </div>
          <p className="text-sm text-foreground/80">{venue?.description ?? ''}</p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="text-xs">
              <BiFoodMenu className="w-3 h-3 mr-1" />
              {venue?.cuisine_type ?? ''}
            </Badge>
            {Array.isArray(venue?.vibe_tags) &&
              venue.vibe_tags.map((tag, i) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Happy Hour Schedule */}
      <Card className="mb-4 bg-card border-border">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FiClock className="w-4 h-4 text-accent" />
            Happy Hour Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="flex items-center gap-3">
            <span className="text-lg font-semibold">
              {venue?.happy_hour_start ?? ''} - {venue?.happy_hour_end ?? ''}
            </span>
            {venue?.is_currently_active && (
              <Badge className="bg-green-600/20 text-green-400 border-green-600/30 text-xs">
                Active Now
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Deals */}
      <Card className="mb-4 bg-card border-border">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <BiDrink className="w-4 h-4 text-accent" />
            Deals
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-2">
          {Array.isArray(venue?.deals) &&
            venue.deals.map((deal, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                <span className="font-medium text-sm">{deal?.item ?? ''}</span>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground text-sm line-through">
                    {deal?.original_price ?? ''}
                  </span>
                  <span className="font-bold text-accent text-sm">{deal?.deal_price ?? ''}</span>
                </div>
              </div>
            ))}
          {(!Array.isArray(venue?.deals) || venue.deals.length === 0) && (
            <p className="text-sm text-muted-foreground">No deals listed.</p>
          )}
        </CardContent>
      </Card>

      {/* Check In */}
      <Button variant="outline" className="w-full mb-4" onClick={handleCheckIn} disabled={checkedIn}>
        {checkedIn ? (
          <>
            <FiCheck className="w-4 h-4 mr-2" />
            Checked In
          </>
        ) : (
          <>
            <FiStar className="w-4 h-4 mr-2" />
            Check In
          </>
        )}
      </Button>

      {/* Plan Outing */}
      <Card className="mb-4 bg-card border-border">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FiUsers className="w-4 h-4 text-accent" />
            Plan a Group Outing
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-3">
          <div>
            <Label htmlFor="groupSize" className="text-xs text-muted-foreground mb-1 block">
              Group Size
            </Label>
            <Input
              id="groupSize"
              type="number"
              min="1"
              max="50"
              value={groupSize}
              onChange={(e) => setGroupSize(e.target.value)}
              className="bg-input border-border"
            />
          </div>
          <div>
            <Label htmlFor="preferredTime" className="text-xs text-muted-foreground mb-1 block">
              Preferred Arrival Time
            </Label>
            <Input
              id="preferredTime"
              type="text"
              placeholder="e.g. 6:00 PM"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="bg-input border-border"
            />
          </div>
          <Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90" onClick={handlePlanOuting} disabled={planLoading}>
            {planLoading ? (
              <span className="flex items-center gap-2">
                <Spinner />
                Generating Plan...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <HiOutlineSparkles className="w-4 h-4" />
                Generate Outing Plan
              </span>
            )}
          </Button>

          {planError && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
              {planError}
              <Button variant="ghost" size="sm" className="ml-2 text-destructive" onClick={handlePlanOuting}>
                Retry
              </Button>
            </div>
          )}

          {activeAgentId === PLANNER_AGENT_ID && planLoading && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              Social Planner Agent is working...
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generated Plan */}
      {plan && (
        <Card className="mb-4 bg-card border-accent/30">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-base font-bold tracking-tight flex items-center gap-2">
              <HiOutlineSparkles className="w-5 h-5 text-accent" />
              {plan?.plan_title ?? 'Your Outing Plan'}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-4">
            {/* Arrival */}
            <div className="p-3 bg-secondary/50 rounded-lg">
              <div className="text-xs text-muted-foreground mb-1">Optimal Arrival</div>
              <div className="font-semibold text-sm">{plan?.optimal_arrival_time ?? ''}</div>
              <p className="text-xs text-muted-foreground mt-1">{plan?.arrival_reasoning ?? ''}</p>
            </div>

            {/* Deal Highlights */}
            <div>
              <div className="text-xs text-muted-foreground mb-2 font-medium">Deal Highlights</div>
              <div className="space-y-1.5">
                {Array.isArray(plan?.deal_highlights) &&
                  plan.deal_highlights.map((highlight, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <BiDrink className="w-3.5 h-3.5 mt-0.5 text-accent flex-shrink-0" />
                      <span>{highlight}</span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Invite Message */}
            <div>
              <div className="text-xs text-muted-foreground mb-2 font-medium">Invite Message</div>
              <div className="p-3 bg-secondary/50 rounded-lg text-sm">
                {plan?.invite_message ?? ''}
                <div className="flex gap-2 mt-3">
                  <Button variant="outline" size="sm" onClick={handleCopyInvite}>
                    {copiedInvite ? (
                      <>
                        <FiCheck className="w-3 h-3 mr-1" /> Copied
                      </>
                    ) : (
                      <>
                        <FiCopy className="w-3 h-3 mr-1" /> Copy
                      </>
                    )}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleShare}>
                    <FiShare2 className="w-3 h-3 mr-1" /> Share
                  </Button>
                </div>
              </div>
            </div>

            {/* Logistics Tips */}
            <div>
              <div className="text-xs text-muted-foreground mb-2 font-medium">Logistics Tips</div>
              <div className="space-y-1.5">
                {Array.isArray(plan?.logistics_tips) &&
                  plan.logistics_tips.map((tip, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <FiNavigation className="w-3.5 h-3.5 mt-0.5 text-muted-foreground flex-shrink-0" />
                      <span>{tip}</span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Savings */}
            <div className="flex items-center justify-between p-3 bg-accent/10 rounded-lg border border-accent/20">
              <span className="text-sm font-medium">Estimated Savings</span>
              <span className="font-bold text-accent">{plan?.estimated_savings ?? 'N/A'}</span>
            </div>

            {/* Group Info */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <FiUsers className="w-3 h-3" />
              <span>
                Plan for {plan?.group_size ?? 0} people at {plan?.venue_name ?? ''}
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ── Explore Screen ──
function ExploreScreen({
  onSelectVenue,
  favorites,
  onToggleFavorite,
  sampleMode,
  profileLocation,
}: {
  onSelectVenue: (venue: Venue) => void
  favorites: FavoriteEntry[]
  onToggleFavorite: (venue: Venue) => void
  sampleMode: boolean
  profileLocation: string
}) {
  const [location, setLocation] = useState('')
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([])
  const [selectedVibes, setSelectedVibes] = useState<string[]>([])
  const [selectedDealTypes, setSelectedDealTypes] = useState<string[]>([])
  const [venues, setVenues] = useState<Venue[]>([])
  const [searchSummary, setSearchSummary] = useState('')
  const [totalResults, setTotalResults] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [hasSearched, setHasSearched] = useState(false)
  const [sortBy, setSortBy] = useState<'distance' | 'deals' | 'ending'>('distance')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  useEffect(() => {
    if (profileLocation && !location) {
      setLocation(profileLocation)
    }
  }, [profileLocation, location])

  useEffect(() => {
    if (sampleMode) {
      setVenues(SAMPLE_VENUES)
      setSearchSummary('Found 4 great happy hour spots near Downtown. Several are active right now!')
      setTotalResults(4)
      setHasSearched(true)
      setLocation('Downtown, San Francisco')
    } else {
      setVenues([])
      setSearchSummary('')
      setTotalResults(0)
      setHasSearched(false)
    }
  }, [sampleMode])

  const toggleFilter = (list: string[], item: string, setter: (v: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item))
    } else {
      setter([...list, item])
    }
  }

  const handleSearch = async () => {
    if (!location.trim()) {
      setError('Please enter a location to search.')
      return
    }
    setLoading(true)
    setError('')
    setVenues([])
    setSearchSummary('')
    setHasSearched(true)
    setActiveAgentId(DISCOVERY_AGENT_ID)

    const cuisines = selectedCuisines.length > 0 ? selectedCuisines.join(', ') : 'Any'
    const vibes = selectedVibes.length > 0 ? selectedVibes.join(', ') : 'Any'
    const dealTypes = selectedDealTypes.length > 0 ? selectedDealTypes.join(', ') : 'Any'

    const message = `Find happy hour deals near ${location.trim()}. Preferences: Cuisine: ${cuisines}. Vibe: ${vibes}. Deal type: ${dealTypes}. Please search for currently active or upcoming happy hours and return structured results.`

    try {
      const result = await callAIAgent(message, DISCOVERY_AGENT_ID)
      if (result?.success) {
        const parsed = parseDiscoveryResponse(result)
        if (parsed) {
          setVenues(Array.isArray(parsed.venues) ? parsed.venues : [])
          setSearchSummary(parsed.search_summary ?? '')
          setTotalResults(parsed.total_results ?? (Array.isArray(parsed.venues) ? parsed.venues.length : 0))
        } else {
          const rawText = result?.response?.result?.text || result?.response?.message || ''
          if (rawText) {
            setSearchSummary(typeof rawText === 'string' ? rawText : '')
          } else {
            setError('No results found. Try a different location or filters.')
          }
        }
      } else {
        setError(result?.error ?? 'Search failed. Please try again.')
      }
    } catch (err: any) {
      setError(err?.message ?? 'Network error. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const isFavorited = (venue: Venue) =>
    Array.isArray(favorites) && favorites.some((f) => f?.venue?.venue_name === venue?.venue_name)

  const sortedVenues = [...venues].sort((a, b) => {
    if (sortBy === 'deals') {
      const aDeals = Array.isArray(a?.deals) ? a.deals.length : 0
      const bDeals = Array.isArray(b?.deals) ? b.deals.length : 0
      return bDeals - aDeals
    }
    if (sortBy === 'ending') {
      const activeFirst = (b?.is_currently_active ? 1 : 0) - (a?.is_currently_active ? 1 : 0)
      return activeFirst
    }
    return 0
  })

  return (
    <div className="space-y-4">
      {/* Location Bar */}
      <div className="relative">
        <FiMapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Enter your location..."
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="pl-9 bg-input border-border"
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSearch()
          }}
        />
      </div>

      {/* Filter Chips */}
      <div className="space-y-3">
        <div>
          <div className="text-xs text-muted-foreground mb-1.5 font-medium flex items-center gap-1">
            <BiFoodMenu className="w-3 h-3" /> Cuisine
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CUISINE_OPTIONS.map((c) => (
              <button
                key={c}
                onClick={() => toggleFilter(selectedCuisines, c, setSelectedCuisines)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${selectedCuisines.includes(c) ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground hover:bg-muted'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-muted-foreground mb-1.5 font-medium flex items-center gap-1">
            <HiOutlineSparkles className="w-3 h-3" /> Vibe
          </div>
          <div className="flex flex-wrap gap-1.5">
            {VIBE_OPTIONS.map((v) => (
              <button
                key={v}
                onClick={() => toggleFilter(selectedVibes, v, setSelectedVibes)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${selectedVibes.includes(v) ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground hover:bg-muted'}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-muted-foreground mb-1.5 font-medium flex items-center gap-1">
            <BiDrink className="w-3 h-3" /> Deal Type
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEAL_TYPE_OPTIONS.map((d) => (
              <button
                key={d}
                onClick={() => toggleFilter(selectedDealTypes, d, setSelectedDealTypes)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${selectedDealTypes.includes(d) ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground hover:bg-muted'}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search Button */}
      <Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90 font-semibold" onClick={handleSearch} disabled={loading}>
        {loading ? (
          <span className="flex items-center gap-2">
            <Spinner />
            Searching...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <FiSearch className="w-4 h-4" />
            Find Happy Hours
          </span>
        )}
      </Button>

      {/* Agent Activity */}
      {activeAgentId === DISCOVERY_AGENT_ID && loading && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
          Happy Hour Discovery Agent is searching...
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-sm text-destructive flex items-center justify-between">
          <span>{error}</span>
          <Button variant="ghost" size="sm" className="text-destructive flex-shrink-0" onClick={handleSearch}>
            Retry
          </Button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {/* Results */}
      {!loading && hasSearched && venues.length > 0 && (
        <>
          {searchSummary && (
            <div className="p-3 bg-secondary/50 rounded-xl text-sm text-muted-foreground">
              {renderMarkdown(searchSummary)}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground mr-1">Sort:</span>
            {(['distance', 'deals', 'ending'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSortBy(s)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${sortBy === s ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground hover:bg-muted'}`}
              >
                {s === 'distance' ? 'Distance' : s === 'deals' ? 'Best Deals' : 'Ending Soon'}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {sortedVenues.map((venue, idx) => (
              <VenueCard
                key={`${venue?.venue_name ?? 'venue'}-${idx}`}
                venue={venue}
                onSelect={() => onSelectVenue(venue)}
                onFavorite={() => onToggleFavorite(venue)}
                isFavorited={isFavorited(venue)}
              />
            ))}
          </div>

          <div className="text-center text-xs text-muted-foreground py-2">
            {totalResults} result{totalResults !== 1 ? 's' : ''} found
          </div>
        </>
      )}

      {/* Empty State */}
      {!loading && hasSearched && venues.length === 0 && !error && !searchSummary && (
        <div className="text-center py-12">
          <FiSearch className="w-10 h-10 mx-auto text-muted-foreground mb-3 opacity-50" />
          <p className="text-sm text-muted-foreground">No happy hours found - try adjusting filters</p>
        </div>
      )}

      {/* Raw text fallback */}
      {!loading && hasSearched && venues.length === 0 && searchSummary && !error && (
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="text-sm">{renderMarkdown(searchSummary)}</div>
          </CardContent>
        </Card>
      )}

      {/* Initial state */}
      {!hasSearched && !sampleMode && (
        <div className="text-center py-16">
          <BiDrink className="w-12 h-12 mx-auto text-accent mb-4 opacity-60" />
          <h3 className="font-semibold text-base mb-2 tracking-tight">Discover Happy Hours</h3>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto">
            Enter your location and set your preferences to find the best deals near you.
          </p>
        </div>
      )}
    </div>
  )
}

// ── Saved & History Screen ──
function SavedScreen({
  favorites,
  history,
  onRemoveFavorite,
  onClearHistory,
}: {
  favorites: FavoriteEntry[]
  history: HistoryEntry[]
  onRemoveFavorite: (venueName: string) => void
  onClearHistory: () => void
}) {
  const [activeTab, setActiveTab] = useState<'favorites' | 'history'>('favorites')

  return (
    <div className="space-y-4">
      <div className="flex rounded-xl bg-secondary/50 p-1">
        <button
          onClick={() => setActiveTab('favorites')}
          className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${activeTab === 'favorites' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          <FiHeart className="w-3.5 h-3.5 inline mr-1.5" />
          Favorites
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${activeTab === 'history' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          <FiCalendar className="w-3.5 h-3.5 inline mr-1.5" />
          History
        </button>
      </div>

      {activeTab === 'favorites' && (
        <div className="space-y-3">
          {Array.isArray(favorites) && favorites.length > 0 ? (
            favorites.map((fav, i) => (
              <Card key={`fav-${fav?.venue?.venue_name ?? i}-${i}`} className="bg-card border-border">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm truncate">{fav?.venue?.venue_name ?? 'Unknown'}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">{fav?.venue?.cuisine_type ?? ''}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Saved {fav?.saved_date ?? ''}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive/80 p-1"
                      onClick={() => onRemoveFavorite(fav?.venue?.venue_name ?? '')}
                    >
                      <FiHeart className="w-4 h-4 fill-current" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-16">
              <FiHeart className="w-10 h-10 mx-auto text-muted-foreground mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">No favorites yet - start exploring!</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-3">
          {Array.isArray(history) && history.length > 0 ? (
            <>
              {history.map((entry, i) => (
                <Card key={`hist-${entry?.venue_name ?? i}-${i}`} className="bg-card border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-sm">{entry?.venue_name ?? 'Unknown'}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">{entry?.cuisine_type ?? ''}</p>
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <FiCalendar className="w-3 h-3" />
                        {entry?.date ?? ''}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button variant="ghost" size="sm" className="w-full text-muted-foreground text-xs" onClick={onClearHistory}>
                Clear History
              </Button>
            </>
          ) : (
            <div className="text-center py-16">
              <FiCalendar className="w-10 h-10 mx-auto text-muted-foreground mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">No check-ins yet</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Profile Screen ──
function ProfileScreen({
  profile,
  onUpdateProfile,
  totalFavorites,
  totalCheckIns,
}: {
  profile: ProfileSettings
  onUpdateProfile: (updates: Partial<ProfileSettings>) => void
  totalFavorites: number
  totalCheckIns: number
}) {
  const [localLocation, setLocalLocation] = useState(profile?.location ?? '')
  const [savedMsg, setSavedMsg] = useState(false)

  useEffect(() => {
    setLocalLocation(profile?.location ?? '')
  }, [profile?.location])

  const handleLocationSave = () => {
    onUpdateProfile({ location: localLocation })
    setSavedMsg(true)
    setTimeout(() => setSavedMsg(false), 2000)
  }

  const toggleCuisine = (cuisine: string) => {
    const current = Array.isArray(profile?.preferred_cuisines) ? profile.preferred_cuisines : []
    if (current.includes(cuisine)) {
      onUpdateProfile({ preferred_cuisines: current.filter((c) => c !== cuisine) })
    } else {
      onUpdateProfile({ preferred_cuisines: [...current, cuisine] })
    }
  }

  const toggleVibe = (vibe: string) => {
    const current = Array.isArray(profile?.preferred_vibes) ? profile.preferred_vibes : []
    if (current.includes(vibe)) {
      onUpdateProfile({ preferred_vibes: current.filter((v) => v !== vibe) })
    } else {
      onUpdateProfile({ preferred_vibes: [...current, vibe] })
    }
  }

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-accent">{totalFavorites}</div>
            <div className="text-xs text-muted-foreground mt-1">Favorites</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-accent">{totalCheckIns}</div>
            <div className="text-xs text-muted-foreground mt-1">Check-ins</div>
          </CardContent>
        </Card>
      </div>

      {/* Default Location */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FiMapPin className="w-4 h-4 text-accent" />
            Default Location
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="flex gap-2">
            <Input
              placeholder="e.g. Downtown, San Francisco"
              value={localLocation}
              onChange={(e) => setLocalLocation(e.target.value)}
              className="bg-input border-border flex-1"
            />
            <Button variant="outline" size="sm" onClick={handleLocationSave} className="flex-shrink-0">
              {savedMsg ? <FiCheck className="w-4 h-4" /> : 'Save'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Preferred Cuisines */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <BiFoodMenu className="w-4 h-4 text-accent" />
            Preferred Cuisines
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="grid grid-cols-2 gap-2">
            {CUISINE_OPTIONS.map((cuisine) => {
              const isSelected = Array.isArray(profile?.preferred_cuisines) ? profile.preferred_cuisines.includes(cuisine) : false
              return (
                <label key={cuisine} className="flex items-center gap-2 cursor-pointer text-sm">
                  <Checkbox checked={isSelected} onCheckedChange={() => toggleCuisine(cuisine)} />
                  <span>{cuisine}</span>
                </label>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Preferred Vibes */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <HiOutlineSparkles className="w-4 h-4 text-accent" />
            Preferred Vibes
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="grid grid-cols-2 gap-2">
            {VIBE_OPTIONS.map((vibe) => {
              const isSelected = Array.isArray(profile?.preferred_vibes) ? profile.preferred_vibes.includes(vibe) : false
              return (
                <label key={vibe} className="flex items-center gap-2 cursor-pointer text-sm">
                  <Checkbox checked={isSelected} onCheckedChange={() => toggleVibe(vibe)} />
                  <span>{vibe}</span>
                </label>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Agent Info */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FiFilter className="w-4 h-4 text-accent" />
            Powered By
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="font-medium">Happy Hour Discovery Agent</span>
            </div>
            <span className="text-muted-foreground">Perplexity</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="font-medium">Social Planner Agent</span>
            </div>
            <span className="text-muted-foreground">OpenAI</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Main Page ──
export default function Page() {
  const [activeTab, setActiveTab] = useState<'explore' | 'saved' | 'profile'>('explore')
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null)
  const [sampleMode, setSampleMode] = useState(false)

  // Persisted state
  const [favorites, setFavorites] = useState<FavoriteEntry[]>([])
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [profile, setProfile] = useState<ProfileSettings>({
    location: '',
    preferred_cuisines: [],
    preferred_vibes: [],
  })

  // Load from localStorage
  useEffect(() => {
    try {
      const storedFavs = localStorage.getItem(LS_FAVORITES)
      if (storedFavs) {
        const parsed = JSON.parse(storedFavs)
        if (Array.isArray(parsed)) setFavorites(parsed)
      }
    } catch {}
    try {
      const storedHist = localStorage.getItem(LS_HISTORY)
      if (storedHist) {
        const parsed = JSON.parse(storedHist)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch {}
    try {
      const storedProfile = localStorage.getItem(LS_PROFILE)
      if (storedProfile) {
        const parsed = JSON.parse(storedProfile)
        if (parsed && typeof parsed === 'object') setProfile(parsed)
      }
    } catch {}
  }, [])

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LS_FAVORITES, JSON.stringify(favorites))
    } catch {}
  }, [favorites])

  useEffect(() => {
    try {
      localStorage.setItem(LS_HISTORY, JSON.stringify(history))
    } catch {}
  }, [history])

  useEffect(() => {
    try {
      localStorage.setItem(LS_PROFILE, JSON.stringify(profile))
    } catch {}
  }, [profile])

  const toggleFavorite = useCallback((venue: Venue) => {
    setFavorites((prev) => {
      const exists = Array.isArray(prev) && prev.some((f) => f?.venue?.venue_name === venue?.venue_name)
      if (exists) {
        return prev.filter((f) => f?.venue?.venue_name !== venue?.venue_name)
      }
      return [
        ...prev,
        {
          venue,
          saved_date: new Date().toLocaleDateString(),
        },
      ]
    })
  }, [])

  const removeFavorite = useCallback((venueName: string) => {
    setFavorites((prev) => (Array.isArray(prev) ? prev.filter((f) => f?.venue?.venue_name !== venueName) : []))
  }, [])

  const checkInVenue = useCallback((venue: Venue) => {
    setHistory((prev) => [
      {
        venue_name: venue?.venue_name ?? 'Unknown',
        cuisine_type: venue?.cuisine_type ?? '',
        date: new Date().toLocaleDateString(),
      },
      ...(Array.isArray(prev) ? prev : []),
    ])
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
  }, [])

  const updateProfile = useCallback((updates: Partial<ProfileSettings>) => {
    setProfile((prev) => ({ ...prev, ...updates }))
  }, [])

  const isFavorited = (venue: Venue) =>
    Array.isArray(favorites) && favorites.some((f) => f?.venue?.venue_name === venue?.venue_name)

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans flex flex-col max-w-lg mx-auto relative">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BiDrink className="w-6 h-6 text-accent" />
              <h1 className="text-lg font-bold tracking-tight">HappyHourNow</h1>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-4 py-4 pb-24">
          {selectedVenue && activeTab === 'explore' ? (
            <VenueDetailView
              venue={selectedVenue}
              onBack={() => setSelectedVenue(null)}
              onCheckIn={() => checkInVenue(selectedVenue)}
              onFavorite={() => toggleFavorite(selectedVenue)}
              isFavorited={isFavorited(selectedVenue)}
              sampleMode={sampleMode}
            />
          ) : (
            <>
              {activeTab === 'explore' && (
                <ExploreScreen
                  onSelectVenue={(venue) => setSelectedVenue(venue)}
                  favorites={favorites}
                  onToggleFavorite={toggleFavorite}
                  sampleMode={sampleMode}
                  profileLocation={profile?.location ?? ''}
                />
              )}
              {activeTab === 'saved' && (
                <SavedScreen
                  favorites={favorites}
                  history={history}
                  onRemoveFavorite={removeFavorite}
                  onClearHistory={clearHistory}
                />
              )}
              {activeTab === 'profile' && (
                <ProfileScreen
                  profile={profile}
                  onUpdateProfile={updateProfile}
                  totalFavorites={Array.isArray(favorites) ? favorites.length : 0}
                  totalCheckIns={Array.isArray(history) ? history.length : 0}
                />
              )}
            </>
          )}
        </main>

        {/* Bottom Tab Navigation */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-lg bg-background/90 backdrop-blur-lg border-t border-border">
          <div className="flex">
            <button
              onClick={() => {
                setActiveTab('explore')
                setSelectedVenue(null)
              }}
              className={`flex-1 py-3 flex flex-col items-center gap-1 transition-colors ${activeTab === 'explore' ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <MdOutlineExplore className="w-5 h-5" />
              <span className="text-xs font-medium">Explore</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('saved')
                setSelectedVenue(null)
              }}
              className={`flex-1 py-3 flex flex-col items-center gap-1 transition-colors ${activeTab === 'saved' ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <FiHeart className="w-5 h-5" />
              <span className="text-xs font-medium">Saved</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('profile')
                setSelectedVenue(null)
              }}
              className={`flex-1 py-3 flex flex-col items-center gap-1 transition-colors ${activeTab === 'profile' ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <FiUser className="w-5 h-5" />
              <span className="text-xs font-medium">Profile</span>
            </button>
          </div>
        </nav>
      </div>
    </ErrorBoundary>
  )
}
