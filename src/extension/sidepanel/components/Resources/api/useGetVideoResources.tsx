import { useQuery } from "@tanstack/react-query";
import { getVideoResources } from "./get-video-resources.api";

function useGetVideoResources(props?: { entityId?: string }) {
  const { entityId } = props || {};
  const { data, isLoading, error } = useQuery({
    queryKey: ["videoResources", entityId],
    queryFn: async () => {
      const response = await getVideoResources(entityId);
      return response;
    },
    enabled: !!entityId,
  });

  return { data: data?.data, isLoading, error };
}

export default useGetVideoResources;
