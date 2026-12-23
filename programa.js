(function(){
var d=document, R=d.documentElement;
if('IntersectionObserver' in window){R.classList.add('anima');
var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('ya');o.unobserve(e.target);}});},{threshold:0.12});
d.querySelectorAll('.entra').forEach(function(n){o.observe(n);});}
})();