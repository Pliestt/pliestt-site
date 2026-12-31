// Keep the local typography usable while an optional remote stylesheet loads.
for(const link of document.querySelectorAll("link[data-friend-fonts]")){
 const enable=()=>{link.media="all"};
 if(link.sheet)enable();
 else link.addEventListener("load",enable,{once:true});
}
