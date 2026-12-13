export const API_URL=(import.meta.env.VITE_API_URL||'http://localhost:8000/api/v1').replace(/\/$/,'');
export const API_ORIGIN=API_URL.replace(/\/api\/v1\/?$/,'');
export type User={id:number;name:string;email?:string;is_active?:boolean;is_admin?:boolean;must_change_password?:boolean};
export type Currency='UYU'|'USD';
export type PlaceCategory='lunch'|'snack'|'dinner';
export type Place={id:number;name:string;category?:PlaceCategory|null;visit_date:string;location?:string|null;notes?:string|null;image_path?:string|null;photos?:string[];currency?:Currency|null;average_rating?:number|null;place_average_rating?:number|null;dish_average_rating?:number|null;ratings?:Rating[];dishes?:Dish[]};
export type Dish={id:number;name:string;description?:string|null;visit_id:number;user_id:number;score:number;notes?:string|null;image_path?:string|null;dish_price?:string|number|null;drink_price?:string|number|null;dessert_price?:string|number|null};
export type Rating={id:number;score:number;comment?:string|null;user_id:number;visit_id:number};
export type TestOutcome={id:number;user_id:number;result?:string|null;image_path?:string|null};
export type TestRecord={id:number;title:string;test_date:string;notes?:string|null;outcomes?:TestOutcome[];result?:string|null;image_path?:string|null};
export type MediaType='series'|'movie';
export type MediaRating={id:number;user_id:number;score:number;opinion?:string|null};
export type MediaEntry={id:number;title:string;media_type:MediaType;watched_date:string;category?:string|null;image_path?:string|null;ratings:MediaRating[];average_rating?:number|null};
export type HotelRating={id:number;user_id:number;score:number;opinion?:string|null};
export type HotelAmenityRatingItem={id:number;user_id:number;score:number};
export type HotelVisit={id:number;name:string;visit_date:string;location?:string|null;image_path?:string|null;ratings:HotelRating[];average_rating?:number|null;total_price?:string|number|null;currency?:Currency|null;has_pool:boolean;pool_heated?:boolean|null;has_breakfast:boolean;pool_ratings:HotelAmenityRatingItem[];pool_average_rating?:number|null;breakfast_ratings:HotelAmenityRatingItem[];breakfast_average_rating?:number|null};
export type SpotStatus='wishlist'|'visited';
export type SpotCategory='park'|'museum'|'beach'|'viewpoint'|'walk'|'nature'|'cultural'|'shopping'|'other';
export type SpotRatingItem={id:number;spot_id:number;user_id:number;score:number;comment?:string|null};
export type Spot={id:number;name:string;location?:string|null;description?:string|null;category?:SpotCategory|null;visit_date?:string|null;notes?:string|null;image_path?:string|null;status:SpotStatus;created_at?:string;updated_at?:string;average_rating?:number|null;ratings?:SpotRatingItem[]};
export type GymRating={id:number;gym_visit_id:number;user_id:number;score:number;opinion?:string|null;created_at?:string;updated_at?:string};
export type GymBathroomRating={id:number;gym_visit_id:number;user_id:number;score:number;created_at?:string;updated_at?:string};
export type Gym={id:number;name:string;visit_date:string;location?:string|null;notes?:string|null;image_path?:string|null;created_at?:string;updated_at?:string;average_rating?:number|null;ratings:GymRating[];bathroom_average_rating?:number|null;bathroom_ratings:GymBathroomRating[]};
// Decimal input: user types whole pesos with NO separator ("1950") -> 1950.00, never 19.50.
// Comma or dot both work as the explicit decimal separator; more than one separator run
// (e.g. "1.950,50") is treated as thousands+decimal. Returns cents as a bigint.
const moneyDigits=(value:string)=>{const clean=value.trim().replace(/[^\d,.-]/g,'');if(!clean||!/[0-9]/.test(clean))return null;const sign=clean.startsWith('-')?'-':'';const unsigned=clean.replace(/^-/,''),separators=[...unsigned.matchAll(/[,.]/g)].map(m=>m.index??0);let whole=unsigned, fraction='00';if(separators.length){const last=separators[separators.length-1],tail=unsigned.slice(last+1).replace(/[,.]/g,'');const decimal=separators.length>1||tail.length<=2;if(decimal){whole=unsigned.slice(0,last).replace(/[,.]/g,'');fraction=tail.padEnd(2,'0').slice(0,2)}else whole=unsigned.replace(/[,.]/g,'')}whole=whole.replace(/\D/g,'')||'0';return BigInt(`${sign==='-'?'-':''}${whole}${fraction}`)};
// bigint inputs are already-computed cents (e.g. a summed total) — never re-run them through
// the decimal-separator parser above, or a value like 195000n would be multiplied by 100 again.
export function parseMoney(value:string|number|bigint|null|undefined):bigint|null{if(value==null||value==='')return null;if(typeof value==='bigint')return value;return moneyDigits(String(value))};
export function moneyToApi(value:string|number|bigint|null|undefined):string|null{const cents=parseMoney(value);if(cents==null)return null;const sign=cents<0n?'-':'',abs=cents<0n?-cents:cents;return `${sign}${abs/100n}.${(abs%100n).toString().padStart(2,'0')}`};
export function formatMoney(value:string|number|bigint|null|undefined,currency:Currency|null|undefined):string|null{const cents=parseMoney(value);if(cents==null||!currency)return null;const sign=cents<0n?'-':'',abs=cents<0n?-cents:cents,whole=(abs/100n).toLocaleString('es-UY'),fraction=(abs%100n).toString().padStart(2,'0');return `${currency} ${sign}${whole},${fraction}`};
function formatApiError(detail:unknown,status:number){if(Array.isArray(detail))return detail.map(x=>typeof x==='object'&&x&&'msg' in x?String(x.msg):String(x)).join(' · ');if(detail&&typeof detail==='object'&&'msg' in detail)return String(detail.msg);return typeof detail==='string'?detail:`No se pudo completar la solicitud (${status})`}
const TOKEN_KEY='twogether_token';
let accessToken:string|null=localStorage.getItem(TOKEN_KEY);
export function getAccessToken(){return accessToken}
export function setAccessToken(token:string|null){accessToken=token;if(token)localStorage.setItem(TOKEN_KEY,token);else localStorage.removeItem(TOKEN_KEY)}
type SessionListener=()=>void;
const sessionExpiredListeners=new Set<SessionListener>();
export function onSessionExpired(cb:SessionListener){sessionExpiredListeners.add(cb);return()=>{sessionExpiredListeners.delete(cb)}}
const AUTH_NO_INTERCEPT:Record<string,true>={'/auth/login':true,'/auth/refresh':true};
async function rawRequest(path:string,options:RequestInit):Promise<Response>{
  const headers=new Headers(options.headers);
  const isLogin=path==='/auth/login';
  if(options.body&&!(options.body instanceof FormData)&&!headers.has('Content-Type')&&!isLogin)headers.set('Content-Type','application/json');
  if(accessToken)headers.set('Authorization',`Bearer ${accessToken}`);
  const body=isLogin&&typeof options.body==='string'?new URLSearchParams(Object.entries(JSON.parse(options.body)) as [string,string][]):options.body;
  return fetch(`${API_URL}${path}`,{...options,headers,body,credentials:'include'});
}
let refreshPromise:Promise<boolean>|null=null;
function refreshAccessToken():Promise<boolean>{
  if(!refreshPromise){
    refreshPromise=(async()=>{
      try{
        const r=await rawRequest('/auth/refresh',{method:'POST',body:JSON.stringify({})});
        if(!r.ok){setAccessToken(null);return false}
        const data=await r.json();
        setAccessToken(data.access_token);
        return true;
      }catch{setAccessToken(null);return false}
      finally{refreshPromise=null}
    })();
  }
  return refreshPromise;
}
export async function api<T>(path:string,options:RequestInit={}):Promise<T>{
  let r=await rawRequest(path,options);
  if(r.status===401&&!AUTH_NO_INTERCEPT[path]){
    const refreshed=await refreshAccessToken();
    if(refreshed)r=await rawRequest(path,options);
    else{sessionExpiredListeners.forEach(cb=>cb());throw new Error('La sesión expiró.')}
  }
  if(!r.ok){const d=await r.json().catch(()=>({}));throw new Error(formatApiError(d.detail,r.status))}
  return r.status===204?undefined as T:r.json();
}
export function imageUrl(path?:string|null){return path?(path.startsWith('http')?path:`${API_ORIGIN}/uploads/${path}`):undefined}
export const endpoints={places:'/places',place:(id:number)=>`/places/${id}`,placeUpload:(id:number)=>`/places/${id}/upload`,ratings:(id:number)=>`/places/${id}/ratings`,dishes:'/dishes',dish:(id:number)=>`/dishes/${id}`,dishUpload:(id:number)=>`/dishes/${id}/upload`,tests:'/tests',test:(id:number)=>`/tests/${id}`,testUpload:(id:number)=>`/tests/${id}/upload`,testOutcomeUpload:(testId:number,outcomeId:number)=>`/tests/${testId}/outcomes/${outcomeId}/upload`,completePlaces:'/places/complete',completeTests:'/tests/complete',media:'/media',mediaItem:(id:number)=>`/media/${id}`,mediaUpload:(id:number)=>`/media/${id}/upload`,hotels:'/hotels',hotel:(id:number)=>`/hotels/${id}`,hotelUpload:(id:number)=>`/hotels/${id}/upload`,hotelAmenityRatingUser:(hotelId:number,amenity:'pool'|'breakfast',userId:number)=>`/hotels/${hotelId}/amenity-ratings/${amenity}/${userId}`,users:'/users',userActive:(id:number)=>`/users/${id}/active`,forcePassword:(id:number)=>`/users/${id}/force-password-change`,changePassword:'/auth/change-password',spots:(status?:SpotStatus,category?:SpotCategory)=>{const params=new URLSearchParams();if(status)params.set('status',status);if(category)params.set('category',category);const qs=params.toString();return qs?`/spots?${qs}`:'/spots'},spot:(id:number)=>`/spots/${id}`,spotUpload:(id:number)=>`/spots/${id}/upload`,spotRatings:(id:number)=>`/spots/${id}/ratings`,spotRatingUser:(spotId:number,userId:number)=>`/spots/${spotId}/ratings/${userId}`,gyms:'/gyms',gym:(id:number)=>`/gyms/${id}`,gymUpload:(id:number)=>`/gyms/${id}/upload`,gymRatingUser:(gymId:number,userId:number)=>`/gyms/${gymId}/ratings/${userId}`,gymBathroomRatingUser:(gymId:number,userId:number)=>`/gyms/${gymId}/bathroom-ratings/${userId}`};
export const updatePlaceComplete=(id:number,data:unknown)=>api<Place>(`/places/${id}/complete`,{method:'PUT',body:JSON.stringify(data)});
export const uploadPlaceImage=(id:number,file:File)=>{const body=new FormData();body.append('image',file);return api<Place>(endpoints.placeUpload(id),{method:'POST',body})};
export const uploadDishImage=(id:number,file:File)=>{const body=new FormData();body.append('image',file);return api<Dish>(endpoints.dishUpload(id),{method:'POST',body})};
export const createTest=(data:unknown)=>api<TestRecord>(endpoints.completeTests,{method:'POST',body:JSON.stringify(data)});
export const updateTest=(id:number,data:unknown)=>api<TestRecord>(`/tests/${id}/complete`,{method:'PUT',body:JSON.stringify(data)});
export const uploadTestOutcomeImage=(testId:number,outcomeId:number,file:File)=>{const body=new FormData();body.append('image',file);return api<TestRecord>(endpoints.testOutcomeUpload(testId,outcomeId),{method:'POST',body})};
export const createPlaceComplete=(data:unknown)=>api<Place>(endpoints.completePlaces,{method:'POST',body:JSON.stringify(data)});
export const upsertSpotRating=(spotId:number,userId:number,data:{score:number;comment?:string|null})=>api<SpotRatingItem>(endpoints.spotRatingUser(spotId,userId),{method:'PUT',body:JSON.stringify(data)});
export const upsertHotelAmenityRating=(hotelId:number,amenity:'pool'|'breakfast',userId:number,data:{score:number})=>api<HotelAmenityRatingItem>(endpoints.hotelAmenityRatingUser(hotelId,amenity,userId),{method:'PUT',body:JSON.stringify(data)});
export const upsertGymRating=(gymId:number,userId:number,data:{score:number;opinion?:string|null})=>api<GymRating>(endpoints.gymRatingUser(gymId,userId),{method:'PUT',body:JSON.stringify(data)});
export const upsertGymBathroomRating=(gymId:number,userId:number,data:{score:number})=>api<GymBathroomRating>(endpoints.gymBathroomRatingUser(gymId,userId),{method:'PUT',body:JSON.stringify(data)});
