export type Role = 'admin' | 'editor' | 'author' | 'viewer';
export type User = { id: string; name: string; email: string; role: Role };
export type Block = { id: string; type: 'paragraph' | 'heading' | 'image' | 'video' | 'embed' | 'quote'; text: string; url: string; caption: string };
export type Article = { id: string; slug: string; title: string; excerpt: string; category: string; cover: string; kind: 'news' | 'video'; status: 'draft' | 'published'; authorId: string; authorName: string; publishedAt: string | null; updatedAt: string; blocks: Block[] };
export type Team = { id: number; name: string; code: string; color: string; score: string; overs: string };
export type Match = { id: string; competition: string; round: string; format: string; category: 'international' | 'league'; status: 'live' | 'upcoming' | 'completed'; startsAt: string; venue: string; note: string; teams: Team[]; toss?: string; batting: {name:string;teamId:number;r:number;b:number;fours:number;sixes:number;sr:string}[]; bowling:{name:string;teamId:number;overs:string;maidens:number;runs:number;wickets:number;economy:string}[]; balls:{ball:string;text:string;runs:string}[]; lineup:{name:string;teamId:number;captain:boolean}[]; sample?: boolean; dataNotice?:string; fetchedAt?:string };
export type Feed = { matches: Match[]; mode:'sample'|'live'|'unavailable'; updatedAt:string; error?:string; provider?:string; notice?:string };
export type Broadcast = { id:string; matchId:string; territory:string; name:string; url:string; note:string; verifiedAt:string };
