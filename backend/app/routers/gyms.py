from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import GymVisit, GymRating, GymBathroomRating, User
from ..schemas import GymVisitCreate, GymVisitOut, GymRatingCreate, GymRatingOut, GymBathroomRatingCreate, GymBathroomRatingOut
from ..auth import get_current_user
from ..uploads import save_upload
router=APIRouter(prefix='/gyms',tags=['gyms'])

# Smart Fit visits follow the same "ratings are optional" shape as Spots: a
# gym visit can be created with no ratings at all, and each person's gym
# score+opinion and bathroom score are added/edited independently later via
# PUT .../ratings/{user_id}. This differs from Hotels/Media/restaurants
# "complete" endpoints, which require both people's ratings up front --
# Smart Fit explicitly must allow one person to rate before the other.

def _avg(ratings):
    return sum(r.score for r in ratings)/len(ratings) if ratings else None

def view(g):
    return {**{k:getattr(g,k) for k in ('id','name','visit_date','location','notes','image_path','created_at','updated_at')},
            'ratings':g.ratings,'average_rating':_avg(g.ratings),
            'bathroom_ratings':g.bathroom_ratings,'bathroom_average_rating':_avg(g.bathroom_ratings)}

@router.get('',response_model=list[GymVisitOut])
def list_gyms(db:Session=Depends(get_db),_=Depends(get_current_user)):
    return [view(g) for g in db.query(GymVisit).order_by(GymVisit.visit_date.desc()).all()]
@router.post('',response_model=GymVisitOut,status_code=201)
def create_gym(data:GymVisitCreate,db:Session=Depends(get_db),_=Depends(get_current_user)):
    g=GymVisit(**data.model_dump()); db.add(g); db.commit(); db.refresh(g); return view(g)
@router.get('/{gym_id}',response_model=GymVisitOut)
def get_gym(gym_id:int,db:Session=Depends(get_db),_=Depends(get_current_user)):
    g=db.get(GymVisit,gym_id)
    if not g: raise HTTPException(404,'Gym visit not found')
    return view(g)
@router.put('/{gym_id}',response_model=GymVisitOut)
def update_gym(gym_id:int,data:GymVisitCreate,db:Session=Depends(get_db),_=Depends(get_current_user)):
    g=db.get(GymVisit,gym_id)
    if not g: raise HTTPException(404,'Gym visit not found')
    for key,value in data.model_dump().items(): setattr(g,key,value)
    db.commit(); db.refresh(g); return view(g)
@router.delete('/{gym_id}',status_code=204)
def delete_gym(gym_id:int,db:Session=Depends(get_db),_=Depends(get_current_user)):
    g=db.get(GymVisit,gym_id)
    if not g: raise HTTPException(404,'Gym visit not found')
    db.delete(g); db.commit()
@router.post('/{gym_id}/upload',response_model=GymVisitOut)
async def upload_gym(gym_id:int,image:UploadFile=File(...),db:Session=Depends(get_db),_=Depends(get_current_user)):
    g=db.get(GymVisit,gym_id)
    if not g: raise HTTPException(404,'Gym visit not found')
    g.image_path=await save_upload(image); db.commit(); db.refresh(g); return view(g)

@router.get('/{gym_id}/ratings',response_model=list[GymRatingOut])
def list_gym_ratings(gym_id:int,db:Session=Depends(get_db),_=Depends(get_current_user)):
    g=db.get(GymVisit,gym_id)
    if not g: raise HTTPException(404,'Gym visit not found')
    return g.ratings
@router.put('/{gym_id}/ratings/{user_id}',response_model=GymRatingOut)
def upsert_gym_rating(gym_id:int,user_id:int,data:GymRatingCreate,db:Session=Depends(get_db),_=Depends(get_current_user)):
    # Authentication only gates access to the app, not which person's rating
    # can be edited: Joaco and Selena routinely share one device/session, so
    # any authenticated user may create or update either person's gym rating
    # by their user_id, same convention as Spots/Hotel amenities.
    g=db.get(GymVisit,gym_id)
    if not g: raise HTTPException(404,'Gym visit not found')
    if not db.get(User,user_id): raise HTTPException(404,'User not found')
    r=db.query(GymRating).filter_by(gym_visit_id=gym_id,user_id=user_id).first()
    if r: r.score=data.score; r.opinion=data.opinion
    else: r=GymRating(gym_visit_id=gym_id,user_id=user_id,score=data.score,opinion=data.opinion); db.add(r)
    db.commit(); db.refresh(r); return r

@router.get('/{gym_id}/bathroom-ratings',response_model=list[GymBathroomRatingOut])
def list_gym_bathroom_ratings(gym_id:int,db:Session=Depends(get_db),_=Depends(get_current_user)):
    g=db.get(GymVisit,gym_id)
    if not g: raise HTTPException(404,'Gym visit not found')
    return g.bathroom_ratings
@router.put('/{gym_id}/bathroom-ratings/{user_id}',response_model=GymBathroomRatingOut)
def upsert_gym_bathroom_rating(gym_id:int,user_id:int,data:GymBathroomRatingCreate,db:Session=Depends(get_db),_=Depends(get_current_user)):
    g=db.get(GymVisit,gym_id)
    if not g: raise HTTPException(404,'Gym visit not found')
    if not db.get(User,user_id): raise HTTPException(404,'User not found')
    r=db.query(GymBathroomRating).filter_by(gym_visit_id=gym_id,user_id=user_id).first()
    if r: r.score=data.score
    else: r=GymBathroomRating(gym_visit_id=gym_id,user_id=user_id,score=data.score); db.add(r)
    db.commit(); db.refresh(r); return r
