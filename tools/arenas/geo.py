"""2D shape helpers. Units are pixels of a 1352x2000 board, y down, characters face left."""
import math, numpy as np
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union
from shapely import affinity as A
def path(pts, step=9):
    """Closed smooth outline through pts; a point (x,y,1) is a sharp corner."""
    n=len(pts); P=[np.array(p[:2],float) for p in pts]; C=[len(p)>2 for p in pts]; out=[]
    for i in range(n):
        p0,p1,p2,p3=P[i-1],P[i],P[(i+1)%n],P[(i+2)%n]; L=np.linalg.norm(p2-p1)
        def tan(a,b,c):
            d1=max(np.linalg.norm(b-a),1e-3); d2=max(np.linalg.norm(c-b),1e-3)
            t=(b-a)/d1*d2+(c-b)/d2*d1; return t/(d1+d2)
        m1=(p2-p1)/max(L,1e-3) if C[i] else tan(p0,p1,p2)
        m2=(p2-p1)/max(L,1e-3) if C[(i+1)%n] else tan(p1,p2,p3)
        k=max(2,int(L/step))
        for j in range(k):
            t=j/k; h=(2*t**3-3*t**2+1,t**3-2*t**2+t,-2*t**3+3*t**2,t**3-t**2)
            out.append(h[0]*p1+h[1]*L*m1+h[2]*p2+h[3]*L*m2)
    return Polygon(out).buffer(0)
def curve(pts, step=8):
    P=[np.array(p,float) for p in pts]; out=[]
    for i in range(len(P)-1):
        p0=P[i-1] if i else 2*P[0]-P[1]; p1,p2=P[i],P[i+1]; p3=P[i+2] if i+2<len(P) else 2*p2-p1
        k=max(2,int(np.linalg.norm(p2-p1)/step))
        for j in range(k):
            t=j/k; out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    out.append(P[-1]); return np.array(out)
def stroke(pts, w0, w1=None, mid=None):
    """Tapered brush line: width w0 at the start, mid in the middle, w1 at the end."""
    c=curve(pts); n=len(c); w1=w0 if w1 is None else w1; mid=(w0+w1)/2 if mid is None else mid
    d=np.gradient(c,axis=0); d/=np.maximum(np.linalg.norm(d,axis=1)[:,None],1e-6); nn=np.stack([-d[:,1],d[:,0]],1)
    t=np.linspace(0,1,n); w=np.where(t<.5,w0+(mid-w0)*np.sin(t*math.pi),w1+(mid-w1)*np.sin(t*math.pi))/2
    g=Polygon(np.concatenate([c+nn*w[:,None],(c-nn*w[:,None])[::-1]])).buffer(0)
    return unary_union([g,Point(c[0]).buffer(max(w[0],.3),8),Point(c[-1]).buffer(max(w[-1],.3),8)])
def ell(x,y,rx,ry,rot=0): return A.rotate(A.scale(Point(x,y).buffer(1,24),rx,ry),rot,origin=(x,y))
def rnd(g,r): return g.buffer(-r).buffer(r*2).buffer(-r)
def diamond(x,y,s,sq=1.12): return A.scale(A.rotate(box(x-s,y-s,x+s,y+s),45,origin=(x,y)).buffer(-s*.35).buffer(s*.35),.9,sq,origin=(x,y))
def star4(x,y,l,r,u,d,k=.17):
    g=path([(x,y-u),(x+r*k,y-u*k*1.2),(x+r,y),(x+r*k,y+d*k*1.1),(x,y+d),(x-l*k,y+d*k*1.1),(x-l,y),(x-l*k,y-u*k*1.2)])
    pts=[]
    for a,b,c in [((x,y-u),(x+r*.12,y-u*.12),(x+r,y)),((x+r,y),(x+r*.12,y+d*.1),(x,y+d)),((x,y+d),(x-l*.12,y+d*.1),(x-l,y)),((x-l,y),(x-l*.12,y-u*.12),(x,y-u))]:
        for t in np.linspace(0,1,16)[:-1]: pts.append([(1-t)**2*a[i]+2*t*(1-t)*b[i]+t*t*c[i] for i in(0,1)])
    return Polygon(pts).buffer(0).buffer(9)
def rim(g,dx,dy=0): return g.difference(A.translate(g,dx,dy))
def hx(c): c=c.lstrip('#'); return [int(c[i:i+2],16) for i in(0,2,4)]
def mix(a,b,t): a,b=hx(a),hx(b); return '#%02x%02x%02x'%tuple(round(a[i]+(b[i]-a[i])*t) for i in range(3))
def ss(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
